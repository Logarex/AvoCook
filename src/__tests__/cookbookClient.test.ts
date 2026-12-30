import { afterEach, describe, expect, it, vi } from "vitest";
import { CookbookClient, CookbookRequestTimeoutError } from "../features/nextcloud/cookbookClient";
import { normalizeRecipe } from "../features/recipes/types";
import { base64Encode } from "../utils/base64";

vi.mock("expo-file-system", () => ({
  File: class {
    constructor(readonly uri: string) {}
    arrayBuffer = vi.fn(async () => new ArrayBuffer(4));
  }
}));

describe("CookbookClient", () => {
  it("counts direct shares once and preserves read-only permissions", async () => {
    const api = new CookbookClient({ serverUrl: "https://cloud.example", username: "bob", appPassword: "secret", userId: "bob" });
    const shared = { share_type: 0, share_with: "bob", share_with_displayname: "Bob", uid_owner: "alice", displayname_owner: "Alice", permissions: 1, path: "/Meals", file_target: "/Meals" };
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => new Response(JSON.stringify({ ocs: { meta: { statuscode: 200 }, data: String(url).includes("/cloud/user") ? { id: "bob" } : [shared, shared] } }), { headers: { "content-type": "application/json" } }));
    const access = await api.getMealPlanAccess("Meals");
    expect(access).toEqual({ complete: true, people: [
      { id: "alice", name: "Alice", owner: true, canEdit: true },
      { id: "bob", name: "Bob", owner: false, canEdit: false },
    ] });
  });
  it("does not guess participant counts for groups", async () => {
    const api = new CookbookClient({ serverUrl: "https://cloud.example", username: "alice", appPassword: "secret", userId: "alice" });
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => new Response(JSON.stringify({ ocs: { meta: { statuscode: 200 }, data: String(url).includes("/cloud/user") ? { id: "alice" } : [{ share_type: 1, share_with: "family", uid_owner: "alice", permissions: 31, path: "/Meals" }] } }), { headers: { "content-type": "application/json" } }));
    expect((await api.getMealPlanAccess("Meals")).complete).toBe(false);
  });
  it("does not expose access records for another incoming folder", async () => {
    const api = new CookbookClient({ serverUrl: "https://cloud.example", username: "alice", appPassword: "secret", userId: "alice" });
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => new Response(JSON.stringify({ ocs: { meta: { statuscode: 200 }, data: String(url).includes("/cloud/user") ? { id: "alice" } : [{ share_type: 0, share_with: "unrelated", uid_owner: "elsewhere", permissions: 31, path: "/Other", file_target: "/Other" }] } }), { headers: { "content-type": "application/json" } }));
    expect((await api.getMealPlanAccess("Meals")).people.map((person) => person.id)).toEqual(["alice"]);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    CookbookClient.setCurrent(null);
  });

  it("keeps the active account unchanged while constructing a client for connection validation", () => {
    const active = new CookbookClient({ serverUrl: "https://active.example", username: "user", appPassword: "secret" });
    CookbookClient.setCurrent(active);
    new CookbookClient({ serverUrl: "https://candidate.example", username: "other", appPassword: "wrong" });
    expect(CookbookClient.getCurrent()).toBe(active);
    CookbookClient.setCurrent(null);
    expect(CookbookClient.getCurrent()).toBeNull();
  });

  it.each(["https://cloud.example.com", "http://192.168.1.50:8080/nextcloud"])(
    "only attaches image credentials to Cookbook endpoints on %s",
    (serverUrl) => {
      const client = new CookbookClient({ serverUrl, username: "user", appPassword: "secret" });
      expect(client.getImageHeaders(client.getRecipeImageUrl("42"))?.Authorization)
        .toBe(`Basic ${base64Encode("user:secret")}`);
      expect(client.getImageHeaders(`${serverUrl}/index.php/apps/cookbook/webapp/recipes/42/image?size=full`))
        .toHaveProperty("Authorization");
      for (const uri of [
        "https://attacker.example/apps/cookbook/api/v1/recipes/42/image",
        `${serverUrl}/other?path=/apps/cookbook/api/v1/recipes/42/image`,
        `${serverUrl}/apps/cookbook/api/v1/recipes/42/image/other`,
        `${serverUrl}/photo.jpg`,
        "file:///photo.jpg"
      ]) {
        expect(client.getImageHeaders(uri)).toBeUndefined();
      }
      const url = new URL(client.getRecipeImageUrl("42"));
      url.protocol = url.protocol === "https:" ? "http:" : "https:";
      expect(client.getImageHeaders(url.toString())).toBeUndefined();
      url.protocol = new URL(serverUrl).protocol;
      url.port = "1234";
      expect(client.getImageHeaders(url.toString())).toBeUndefined();
    }
  );

  it.each(["/Recipes/../photo.jpg", "/Recipes/./photo.jpg"])(
    "rejects destructive WebDAV paths containing dot segments: %s",
    async (path) => {
      const fetchMock = vi.spyOn(globalThis, "fetch");
      const client = new CookbookClient({
        serverUrl: "https://cloud.example.com", username: "user", appPassword: "secret", userId: "user"
      });
      await expect(client.deleteWebDavFile(path)).rejects.toThrow("Invalid Nextcloud file path");
      expect(fetchMock).not.toHaveBeenCalled();
    }
  );

  it.each(["https://cloud.example.com", "http://192.168.1.50:8080/nextcloud"])(
    "preserves the POST body and authentication when falling back to pretty URLs on %s",
    async (serverUrl) => {
      const fetchMock = vi.spyOn(globalThis, "fetch")
        .mockResolvedValueOnce(new Response("Not found", { status: 404 }))
        .mockResolvedValueOnce(new Response("123", { status: 200, headers: { "Content-Type": "application/json" } }));
      const client = new CookbookClient({ serverUrl, username: "user", appPassword: "secret" });
      expect(await client.createRecipe(normalizeRecipe({ name: "Cake" }))).toBe(123);
      expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual([
        `${serverUrl}/index.php/apps/cookbook/api/v1/recipes`,
        `${serverUrl}/apps/cookbook/api/v1/recipes`
      ]);
      const [first, fallback] = fetchMock.mock.calls.map(([, options]) => options!);
      expect(fallback.body).toBe(first.body);
      expect(fallback.method).toBe("POST");
      expect(new Headers(fallback.headers).get("Authorization"))
        .toBe(`Basic ${base64Encode("user:secret")}`);
    }
  );

  it("validates an HTTP Nextcloud connection and lists recipes without upgrading the protocol", async () => {
    const serverUrl = "http://192.168.1.50:8080/nextcloud";
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
      const payload = String(url).endsWith("/ocs/v2.php/cloud/user?format=json")
        ? { ocs: { meta: { status: "ok", statuscode: 100 }, data: { id: "reedstrm" } } }
        : [{ id: "123", name: "Chocolate cake" }];
      return new Response(JSON.stringify(payload), {
        headers: { "Content-Type": "application/json" },
        status: 200
      });
    });
    const client = new CookbookClient({
      serverUrl,
      username: "reedstrm",
      appPassword: "app-password"
    });

    expect(await client.validateConnection()).toEqual({ id: "reedstrm" });
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual([
      `${serverUrl}/ocs/v2.php/cloud/user?format=json`,
      `${serverUrl}/index.php/apps/cookbook/api/v1/recipes`
    ]);
    for (const [, options] of fetchMock.mock.calls) {
      expect(new Headers(options?.headers).get("Authorization")).toBe(
        `Basic ${base64Encode("reedstrm:app-password")}`
      );
    }
    expect(client.getRecipeImageUrl("123")).toBe(
      `${serverUrl}/index.php/apps/cookbook/api/v1/recipes/123/image?size=thumb`
    );
  });

  it.each(["https://cloud.example.com", "http://192.168.1.50:8080/nextcloud"])(
    "creates a recipe on %s without sending a local recipe id",
    async (serverUrl) => {
      const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response(JSON.stringify(123), {
          headers: { "Content-Type": "application/json" },
          status: 200
        })
      );
      const client = new CookbookClient({
        serverUrl,
        username: "reedstrm",
        appPassword: "app-password"
      });

      await client.createRecipe(
        normalizeRecipe({
          id: "local-abc",
          name: "Chocolate cake",
          recipeIngredient: ["flour"],
          recipeInstructions: ["Bake."],
          localMeta: {
            timers: [{ id: "timer-1", label: "Bake", minutes: 20 }]
          }
        })
      );

      const [, options] = fetchMock.mock.calls[0];
      const body = JSON.parse(String(options?.body));
      expect(options?.credentials).toBe("omit");
      expect(body.id).toBeUndefined();
      expect(body.localMeta).toBeUndefined();
      expect(body.prepTime).toBeUndefined();
      expect(body.nutrition).toBeUndefined();
      expect(body.name).toBe("Chocolate cake");
      expect(String(fetchMock.mock.calls[0][0])).toBe(
        `${serverUrl}/index.php/apps/cookbook/api/v1/recipes`
      );
    }
  );

  it.each(["https://cloud.example.com", "http://nextcloud.local:8080/nextcloud"])(
    "normalizes relative Cookbook image URLs on %s",
    async (serverUrl) => {
      vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response(
          JSON.stringify({
            id: "3254",
            name: "Chocolate cake",
            image: "/apps/cookbook/webapp/recipes/3254/image?size=full",
            imageUrl: "/apps/cookbook/webapp/recipes/3254/image?size=thumb",
            imagePlaceholderUrl:
              "/apps/cookbook/webapp/recipes/3254/image?size=thumb16"
          }),
          {
            headers: { "Content-Type": "application/json" },
            status: 200
          }
        )
      );
      const client = new CookbookClient({
        serverUrl: `${serverUrl}/`,
        username: "reedstrm",
        userId: "reedstrm",
        appPassword: "app-password"
      });

      const recipe = await client.getRecipe("3254");

      expect(recipe.image).toBe(
        `${serverUrl}/index.php/apps/cookbook/api/v1/recipes/3254/image?size=full`
      );
      expect(recipe.imageUrl).toBe(
        `${serverUrl}/index.php/apps/cookbook/api/v1/recipes/3254/image?size=thumb`
      );
      expect(recipe.imagePlaceholderUrl).toBe(
        `${serverUrl}/index.php/apps/cookbook/api/v1/recipes/3254/image?size=thumb16`
      );
    }
  );

  it("repairs legacy Cookbook image endpoint sizes from v1 data", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          id: "1380499",
          name: "Chocolate cake",
          image:
            "https://cloud.example.com/apps/cookbook/webapp/recipes/1380499/image?size=fulld",
          imageUrl:
            "/apps/cookbook/api/v1/recipes/1380499/image?size=thumbd",
          imagePlaceholderUrl:
            "/apps/cookbook/api/v1/recipes/1380499/image?size=thumb16d"
        }),
        {
          headers: { "Content-Type": "application/json" },
          status: 200
        }
      )
    );
    const client = new CookbookClient({
      serverUrl: "https://cloud.example.com/",
      username: "reedstrm",
      userId: "reedstrm",
      appPassword: "app-password"
    });

    const recipe = await client.getRecipe("1380499");

    expect(recipe.image).toBe(
      "https://cloud.example.com/apps/cookbook/api/v1/recipes/1380499/image?size=full"
    );
    expect(recipe.imageUrl).toBe(
      "https://cloud.example.com/index.php/apps/cookbook/api/v1/recipes/1380499/image?size=thumb"
    );
    expect(recipe.imagePlaceholderUrl).toBe(
      "https://cloud.example.com/index.php/apps/cookbook/api/v1/recipes/1380499/image?size=thumb16"
    );
  });

  it("keeps Nextcloud file paths used as Cookbook image sources relative", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          id: "3254",
          name: "Baguette",
          image: "/AvoCook Images/baguette.jpg",
          imageUrl: "/AvoCook Images/baguette.jpg",
          imagePlaceholderUrl: "/AvoCook Images/baguette.jpg"
        }),
        {
          headers: { "Content-Type": "application/json" },
          status: 200
        }
      )
    );
    const client = new CookbookClient({
      serverUrl: "https://cloud.example.com/",
      username: "reedstrm",
      appPassword: "app-password"
    });

    const recipe = await client.getRecipe("3254");

    expect(recipe.image).toBe("/AvoCook Images/baguette.jpg");
    expect(recipe.imageUrl).toBe("/AvoCook Images/baguette.jpg");
    expect(recipe.imagePlaceholderUrl).toBe("/AvoCook Images/baguette.jpg");
  });

  it.each(["https://cloud.example.com", "http://192.168.1.50:8080/nextcloud"])(
    "uploads images over WebDAV on %s using the resolved Nextcloud user id",
    async (serverUrl) => {
      const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response("", {
          status: 201
        })
      );
      const client = new CookbookClient({
        serverUrl: `${serverUrl}/`,
        username: "reed@example.com",
        userId: "reedstrm",
        appPassword: "app-password"
      });

      const remotePath = await client.uploadRecipeImage(
        "file:///documents/recipe-images/photo.jpg"
      );

      expect(remotePath).toBe("/AvoCook Images/photo.jpg");
      expect(String(fetchMock.mock.calls[0][0])).toBe(
        `${serverUrl}/remote.php/dav/files/reedstrm/AvoCook%20Images/photo.jpg`
      );
      expect(fetchMock.mock.calls[0][1]?.credentials).toBe("omit");
      expect(
        new Headers(fetchMock.mock.calls[0][1]?.headers).get(
          "X-NC-WebDAV-AutoMkcol"
        )
      ).toBe("1");
    }
  );

  it.each([201, 204])(
    "accepts an empty HTTP %s photo upload response with a default HTML content type",
    async (status) => {
      const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response(null, { status, headers: { "Content-Type": "text/html; charset=UTF-8" } })
      );
      const client = new CookbookClient({
        serverUrl: "https://cloud.example.com",
        username: "user",
        userId: "user",
        appPassword: "secret"
      });

      await expect(client.uploadRecipeImage("file:///documents/photo.jpg"))
        .resolves.toBe("/AvoCook Images/photo.jpg");
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock.mock.calls[0][1]?.method).toBe("PUT");
    }
  );

  it("accepts an empty HTML-labelled MKCOL response before retrying a photo upload", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(null, { status: 409 }))
      .mockResolvedValueOnce(new Response(null, { status: 201, headers: { "Content-Type": "text/html" } }))
      .mockResolvedValueOnce(new Response(null, { status: 204, headers: { "Content-Type": "text/html" } }));
    const client = new CookbookClient({
      serverUrl: "https://cloud.example.com", username: "user", userId: "user", appPassword: "secret"
    });
    await expect(client.uploadRecipeImage("file:///documents/photo.jpg"))
      .resolves.toBe("/AvoCook Images/photo.jpg");
    expect(fetchMock.mock.calls.map(([, options]) => options?.method)).toEqual(["PUT", "MKCOL", "PUT"]);
  });

  it.each([200, 201])("rejects a real HTML page during photo upload even with HTTP %s", async (status) => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("<html>Log in</html>", { status, headers: { "Content-Type": "text/html" } })
    );
    const client = new CookbookClient({
      serverUrl: "https://cloud.example.com", username: "user", userId: "user", appPassword: "secret"
    });
    await expect(client.uploadRecipeImage("file:///documents/photo.jpg")).rejects.toThrow("web page");
  });

  it("falls back to explicit MKCOL when WebDAV auto directory creation is unavailable", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(
      async (_url, options) => {
        const headers = new Headers(options?.headers);
        if (
          options?.method === "PUT" &&
          headers.get("X-NC-WebDAV-AutoMkcol") === "1"
        ) {
          return new Response("", { status: 409 });
        }

        return new Response("", { status: 201 });
      }
    );
    const client = new CookbookClient({
      serverUrl: "https://cloud.example.com/",
      username: "reedstrm",
      userId: "reedstrm",
      appPassword: "app-password"
    });

    const remotePath = await client.uploadRecipeImage(
      "file:///documents/recipe-images/photo.jpg"
    );

    expect(remotePath).toBe("/AvoCook Images/photo.jpg");
    expect(fetchMock.mock.calls.map(([, options]) => options?.method)).toEqual([
      "PUT",
      "MKCOL",
      "PUT"
    ]);
    expect(String(fetchMock.mock.calls[1][0])).toBe(
      "https://cloud.example.com/remote.php/dav/files/reedstrm/AvoCook%20Images"
    );
  });

  it("falls back to the legacy WebDAV endpoint when dav-files rejects auth", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(
      async (url) => {
        const urlText = String(url);
        if (urlText.includes("/remote.php/dav/files/")) {
          return new Response("", { status: 401 });
        }

        if (urlText.includes("/remote.php/webdav/")) {
          return new Response("", { status: 201 });
        }

        throw new Error(`Unexpected request: ${urlText}`);
      }
    );
    const client = new CookbookClient({
      serverUrl: "https://cloud.example.com/",
      username: "reed@example.com",
      userId: "reedstrm",
      appPassword: "app-password"
    });

    const remotePath = await client.uploadRecipeImage(
      "file:///documents/recipe-images/photo.jpg"
    );

    expect(remotePath).toBe("/AvoCook Images/photo.jpg");
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      "https://cloud.example.com/remote.php/dav/files/reedstrm/AvoCook%20Images/photo.jpg"
    );
    expect(String(fetchMock.mock.calls[1][0])).toBe(
      "https://cloud.example.com/remote.php/dav/files/reedstrm/AvoCook%20Images/photo.jpg"
    );
    expect(String(fetchMock.mock.calls[2][0])).toBe(
      "https://cloud.example.com/remote.php/webdav/AvoCook%20Images/photo.jpg"
    );
  });

  it("loads the WebDAV user id lazily for existing stored credentials", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(
      async (url) => {
        if (String(url).endsWith("/ocs/v2.php/cloud/user?format=json")) {
          return new Response(
            JSON.stringify({
              ocs: {
                meta: { status: "ok", statuscode: 100 },
                data: { id: "reedstrm" }
              }
            }),
            {
              headers: { "Content-Type": "application/json" },
              status: 200
            }
          );
        }

        return new Response("", { status: 201 });
      }
    );
    const client = new CookbookClient({
      serverUrl: "https://cloud.example.com/",
      username: "reed@example.com",
      appPassword: "app-password"
    });

    await client.uploadRecipeImage("file:///documents/recipe-images/photo.jpg");

    expect(String(fetchMock.mock.calls[1][0])).toBe(
      "https://cloud.example.com/remote.php/dav/files/reedstrm/AvoCook%20Images/photo.jpg"
    );
  });

  it("retries WebDAV auth with the resolved user id when login auth is rejected", async () => {
    const loginAuthorization = `Basic ${base64Encode(
      "reed@example.com:app-password"
    )}`;
    const userIdAuthorization = `Basic ${base64Encode("reedstrm:app-password")}`;
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(
      async (url, options) => {
        if (String(url).endsWith("/ocs/v2.php/cloud/user?format=json")) {
          return new Response(
            JSON.stringify({
              ocs: {
                meta: { status: "ok", statuscode: 100 },
                data: { id: "reedstrm" }
              }
            }),
            {
              headers: { "Content-Type": "application/json" },
              status: 200
            }
          );
        }

        const authorization = new Headers(options?.headers).get("Authorization");
        if (authorization === loginAuthorization) {
          return new Response("", { status: 401 });
        }
        if (authorization === userIdAuthorization) {
          return new Response("", { status: 201 });
        }

        throw new Error(`Unexpected request: ${String(url)}`);
      }
    );
    const client = new CookbookClient({
      serverUrl: "https://cloud.example.com/",
      username: "reed@example.com",
      appPassword: "app-password"
    });

    const remotePath = await client.uploadRecipeImage(
      "file:///documents/recipe-images/photo.jpg"
    );

    expect(remotePath).toBe("/AvoCook Images/photo.jpg");
    expect(new Headers(fetchMock.mock.calls[1][1]?.headers).get("Authorization"))
      .toBe(loginAuthorization);
    expect(new Headers(fetchMock.mock.calls[2][1]?.headers).get("Authorization"))
      .toBe(userIdAuthorization);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("deletes Cookbook recipe image files from the configured recipe folder", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(
      async (url, options) => {
        if (String(url).endsWith("/apps/cookbook/api/v1/config")) {
          return new Response(JSON.stringify({ folder: "/Mes recettes" }), {
            headers: { "Content-Type": "application/json" },
            status: 200
          });
        }

        expect(options?.method).toBe("DELETE");
        return new Response("", { status: 200 });
      }
    );
    const client = new CookbookClient({
      serverUrl: "https://cloud.example.com/",
      username: "reedstrm",
      userId: "reedstrm",
      appPassword: "app-password"
    });

    await client.deleteCookbookRecipeImages('Pain / beurre: miel? "test"');

    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(String(fetchMock.mock.calls[1][0])).toBe(
      "https://cloud.example.com/remote.php/dav/files/reedstrm/Mes%20recettes/Pain%20_%20beurre_%20miel_%20_test_/full.jpg"
    );
    expect(String(fetchMock.mock.calls[2][0])).toBe(
      "https://cloud.example.com/remote.php/dav/files/reedstrm/Mes%20recettes/Pain%20_%20beurre_%20miel_%20_test_/thumb.jpg"
    );
    expect(String(fetchMock.mock.calls[3][0])).toBe(
      "https://cloud.example.com/remote.php/dav/files/reedstrm/Mes%20recettes/Pain%20_%20beurre_%20miel_%20_test_/thumb16.jpg"
    );
  });
});

describe("Cookbook image and cache compatibility", () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ["https://cloud.example.com", "/index.php/apps/cookbook/webapp/recipes/42/image?size=fulld", "https://cloud.example.com/index.php/apps/cookbook/api/v1/recipes/42/image"],
    ["https://cloud.example.com/nextcloud", "/nextcloud/index.php/apps/cookbook/webapp/recipes/42/image?size=full", "https://cloud.example.com/nextcloud/index.php/apps/cookbook/api/v1/recipes/42/image"],
    ["https://cloud.example.com/nextcloud", "/nextcloud/apps/cookbook/webapp/recipes/42/image?size=full", "https://cloud.example.com/nextcloud/apps/cookbook/api/v1/recipes/42/image"]
  ])("resolves Cookbook's installation-relative image %s %s", (serverUrl, imageUrl, expectedPath) => {
    const client = new CookbookClient({ serverUrl, username: "user", appPassword: "secret" });
    const recipe = client.normalizeRecipeImageUrls({ imageUrl, dateModified: "2026-10-11T12:00:00Z" });
    const image = new URL(recipe.imageUrl!);
    expect(`${image.origin}${image.pathname}`).toBe(expectedPath);
    expect(image.searchParams.get("size")).toBe("full");
    expect(image.searchParams.get("v")).toBe("2026-10-11T12:00:00Z");
    expect(client.getImageHeaders(recipe.imageUrl!)).toHaveProperty("Authorization");
  });

  it("keeps ordinary recipe-folder image paths and external image URLs intact", () => {
    const client = new CookbookClient({ serverUrl: "https://cloud.example.com", username: "user", appPassword: "secret" });
    const recipe = client.normalizeRecipeImageUrls({ image: "/Recipes/Soup/full.jpg", imageUrl: "https://images.example/photo.jpg", dateModified: "2026" });
    expect(recipe.image).toBe("/Recipes/Soup/full.jpg");
    expect(recipe.imageUrl).toBe("https://images.example/photo.jpg");
    expect(client.getImageHeaders(recipe.imageUrl!)).toBeUndefined();
  });

  it("requests fresh JSON and uses the working pretty-URL route for image fallbacks", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("Not found", { status: 404 }))
      .mockResolvedValueOnce(new Response("[]", { headers: { "Content-Type": "application/json" } }));
    const client = new CookbookClient({ serverUrl: "https://cloud.example.com/nextcloud", username: "user", appPassword: "secret" });
    await client.listRecipes();
    for (const [, options] of fetchMock.mock.calls) {
      expect(options?.cache).toBe("no-store");
      expect(new Headers(options?.headers).get("Cache-Control")).toBe("no-cache, no-store");
    }
    expect(client.getRecipeImageUrl("42")).toBe("https://cloud.example.com/nextcloud/apps/cookbook/api/v1/recipes/42/image?size=thumb");
  });
});

describe("Cookbook mutation response validation", () => {
  afterEach(() => vi.restoreAllMocks());
  it.each([5325, "5325", " 5325\n"])("accepts a numeric creation ID: %j", async (payload) => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify(payload), { headers: { "Content-Type": "application/json" } }));
    const client = new CookbookClient({ serverUrl: "https://cloud.example.com", username: "user", appPassword: "secret" });
    expect(String(await client.createRecipe(normalizeRecipe({ name: "Soup" })))).toBe("5325");
  });
  it.each([null, {}, 0, -1, 1.5, "OK", "0", "local-123"])("rejects an invalid creation response without replaying POST: %j", async (payload) => {
    const request = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify(payload), { headers: { "Content-Type": "application/json" } }));
    const client = new CookbookClient({ serverUrl: "https://cloud.example.com", username: "user", appPassword: "secret" });
    await expect(client.createRecipe(normalizeRecipe({ name: "Soup" }))).rejects.toThrow("valid recipe ID");
    expect(request).toHaveBeenCalledTimes(1);
  });
  it("identifies a recipe list returned for POST without replaying the creation", async () => {
    const request = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response('[{"id":5325,"name":"Private recipe"}]', { headers: { "Content-Type": "application/json" } }));
    const client = new CookbookClient({ serverUrl: "https://cloud.example.com", username: "user", appPassword: "secret" });
    await expect(client.createRecipe(normalizeRecipe({ name: "Soup" }))).rejects.toThrow("Check Nextcloud or proxy redirects");
    expect(request).toHaveBeenCalledTimes(1);
  });
  it("does not acknowledge a deletion redirected to a login page", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("<html>Sign in</html>", { headers: { "Content-Type": "text/html" } }));
    const client = new CookbookClient({ serverUrl: "https://cloud.example.com", username: "user", appPassword: "secret" });
    await expect(client.deleteRecipe("42")).rejects.toThrow("web page instead of an API response");
  });
});

describe("HTTP failure recovery", () => {
  afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });
  const makeClient = () => new CookbookClient({ serverUrl: "https://cloud.example.com", username: "login", userId: "user", appPassword: "secret" });

  it("uses the installation root for WebDAV and account identity when login URL includes index.php", async () => {
    const credentials = { serverUrl: "https://cloud.example.com/nextcloud", username: "login", userId: "user", appPassword: "secret" };
    const client = new CookbookClient({ ...credentials, serverUrl: `${credentials.serverUrl}/index.php` });
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}"));
    await client.getJsonWebDav("recipe.json");
    expect(fetchMock.mock.calls[0][0]).toBe("https://cloud.example.com/nextcloud/remote.php/dav/files/user/recipe.json");
    expect(client.getAccountKey()).toBe(new CookbookClient(credentials).getAccountKey());
  });

  it("uses the requested ID if an older server omits it from the recipe body", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response('{"name":"Soup"}', { headers: { "Content-Type": "application/json" } }));
    expect((await makeClient().getRecipe("42")).id).toBe("42");
  });

  it("rejects a recipe response with a different ID", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response('{"id":"99","name":"Wrong recipe"}', { headers: { "Content-Type": "application/json" } }));
    await expect(makeClient().getRecipe("42")).rejects.toThrow("different recipe ID");
  });

  it("keeps the timeout active while a WebDAV response body stalls", async () => {
    vi.useFakeTimers();
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, options) => new Response(new ReadableStream({
      start(controller) { options?.signal?.addEventListener("abort", () => controller.error(new Error("Aborted stalled body"))); }
    }), { headers: { "Content-Type": "application/json" } }));
    const client = makeClient();
    const rejected = expect(client.getJsonWebDav("recipe.json")).rejects.toThrow("Aborted stalled body");
    await vi.advanceTimersByTimeAsync(15_001);
    await rejected;
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response('{"name":"Recovered"}'));
    expect(await client.getJsonWebDav("recipe.json")).toEqual({ name: "Recovered" });
  });

  it.each([401, 403, 429, 500, 502, 503])("does not hide fallback HTTP %s behind the initial 404", async (status) => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("missing route", { status: 404 }))
      .mockImplementation(async () => new Response("server error", { status }));
    await expect(makeClient().getRecipe("42")).rejects.toMatchObject({ status });
  });

  it("rejects a login page returned as a successful WebDAV write", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("<html>Log in</html>", { headers: { "Content-Type": "text/html" } }));
    await expect(makeClient().putJsonWebDav("recipe.json", { name: "Cake" })).rejects.toThrow("web page");
  });

  it("reuses the working Cookbook route after a pretty-URL fallback", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("", { status: 404 }))
      .mockResolvedValueOnce(new Response("[]", { headers: { "Content-Type": "application/json" } }))
      .mockResolvedValueOnce(new Response("[]", { headers: { "Content-Type": "application/json" } }));
    const client = makeClient();
    await client.listRecipes(); await client.listRecipes();
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual([
      "https://cloud.example.com/index.php/apps/cookbook/api/v1/recipes",
      "https://cloud.example.com/apps/cookbook/api/v1/recipes",
      "https://cloud.example.com/apps/cookbook/api/v1/recipes"
    ]);
  });

  it("retries resolving the WebDAV user ID after a transient OCS failure", async () => {
    const client = new CookbookClient({ serverUrl: "https://cloud.example.com", username: "email@example.com", appPassword: "secret" });
    const lookup = vi.spyOn(client, "getCurrentUser")
      .mockRejectedValueOnce(new Error("Offline"))
      .mockResolvedValueOnce({ id: "real-user-id" });
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response("{}"));
    await client.getJsonWebDav("first.json");
    await client.getJsonWebDav("second.json");
    expect(lookup).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.lastCall?.[0])).toContain("/dav/files/real-user-id/");
  });
});

describe("versioned WebDAV JSON", () => {
  afterEach(() => vi.restoreAllMocks());
  it("returns the response ETag and sends exact version preconditions for updates and creates", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response('{"hello":"world"}', { headers: { ETag: '"version-1"' } }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 201 }));
    const client = new CookbookClient({ serverUrl: "https://cloud.example", username: "alice", userId: "alice", appPassword: "secret" });
    const result = await client.getJsonWebDavVersioned("AvoCook/kitchen.json");
    expect(result).toEqual({ data: { hello: "world" }, etag: '"version-1"' });
    await client.putJsonWebDav("AvoCook/kitchen.json", {}, result.etag);
    expect(new Headers(fetchMock.mock.calls[1][1]?.headers).get("If-Match")).toBe('"version-1"');
    await client.putJsonWebDav("AvoCook/new.json", {}, null);
    expect(new Headers(fetchMock.mock.calls[2][1]?.headers).get("If-None-Match")).toBe("*");
  });
});


describe("transient Cookbook read recovery", () => {
  const client = () => new CookbookClient({ serverUrl: "https://cloud.example", username: "user", appPassword: "secret" });
  const ok = () => new Response("[]", { headers: { "Content-Type": "application/json" } });
  afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

  it("recovers a temporary network failure without failing the recipe list", async () => {
    vi.useFakeTimers();
    const request = vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new TypeError("Network request failed")).mockResolvedValueOnce(ok());
    const result = client().listRecipes();
    await vi.advanceTimersByTimeAsync(400);
    expect(await result).toEqual([]);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it.each([502, 503, 504])("recovers a transient HTTP %s read", async (status) => {
    vi.useFakeTimers();
    const request = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response("unavailable", { status })).mockResolvedValueOnce(ok());
    const result = client().listRecipes();
    await vi.advanceTimersByTimeAsync(400);
    expect(await result).toEqual([]);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("stops after one retry and preserves the network error", async () => {
    vi.useFakeTimers();
    const error = new TypeError("Network request failed");
    const request = vi.spyOn(globalThis, "fetch").mockRejectedValue(error);
    const result = expect(client().listRecipes()).rejects.toBe(error);
    await vi.advanceTimersByTimeAsync(400);
    await result;
    expect(request).toHaveBeenCalledTimes(2);
  });

  it.each([401, 403, 429, 500])("does not retry HTTP %s", async (status) => {
    const request = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("error", { status }));
    await expect(client().listRecipes()).rejects.toMatchObject({ status });
    expect(request).toHaveBeenCalledTimes(1);
  });

  it.each(["create", "delete"])("does not replay a failed %s", async (operation) => {
    const error = new TypeError("Network request failed");
    const request = vi.spyOn(globalThis, "fetch").mockRejectedValue(error);
    const api = client();
    await expect(operation === "create" ? api.createRecipe(normalizeRecipe({ name: "Soup" })) : api.deleteRecipe("42")).rejects.toBe(error);
    expect(request).toHaveBeenCalledTimes(1);
  });
});

describe("slow Nextcloud responses on Android", () => {
  const client = () => new CookbookClient({ serverUrl: "https://cloud.example", username: "user", appPassword: "secret" });
  const ok = () => new Response("[]", { headers: { "Content-Type": "application/json" } });
  // Match Expo Android's error, which is not an AbortError or TypeError.
  const cancelled = () => new Error("fetch failed: Fetch request has been canceled");
  const waitForAbort = (_url: unknown, options?: RequestInit) => new Promise<Response>((_resolve, reject) => {
    if (options?.signal?.aborted) { reject(cancelled()); return; }
    options?.signal?.addEventListener("abort", () => reject(cancelled()), { once: true });
  });
  afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

  it.each(["list", "detail"])("allows a %s response slower than the previous 15-second limit", async (endpoint) => {
    vi.useFakeTimers();
    const request = vi.spyOn(globalThis, "fetch").mockImplementation((_url, options) => new Promise((resolve, reject) => {
      const timer = setTimeout(() => resolve(new Response(JSON.stringify(endpoint === "list" ? [] : { id: "42", name: "Soup" }), {
        headers: { "Content-Type": "application/json" },
      })), 20000);
      options?.signal?.addEventListener("abort", () => { clearTimeout(timer); reject(cancelled()); }, { once: true });
    }));
    const api = client();
    const result = endpoint === "list" ? api.listRecipes() : api.getRecipe("42");
    await vi.advanceTimersByTimeAsync(15000);
    expect(request.mock.calls[0][1]?.signal?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(5000);
    expect(await result).toEqual(endpoint === "list" ? [] : expect.objectContaining({ id: "42", name: "Soup" }));
    expect(request).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("retries a read once after its timeout even when Expo throws a generic cancellation error", async () => {
    vi.useFakeTimers();
    const request = vi.spyOn(globalThis, "fetch").mockImplementationOnce(waitForAbort).mockResolvedValueOnce(ok());
    const result = client().listRecipes();
    await vi.advanceTimersByTimeAsync(30000);
    expect(request.mock.calls[0][1]?.signal?.aborted).toBe(true);
    expect(request).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(400);
    expect(await result).toEqual([]);
    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.calls[1][1]?.signal?.aborted).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("also recovers when the response body stalls after the headers arrive", async () => {
    vi.useFakeTimers();
    const request = vi.spyOn(globalThis, "fetch").mockImplementationOnce(async (_url, options) => {
      const response = ok();
      vi.spyOn(response, "text").mockImplementation(() => new Promise((_resolve, reject) => {
        options?.signal?.addEventListener("abort", () => reject(cancelled()), { once: true });
      }));
      return response;
    }).mockResolvedValueOnce(ok());
    const result = client().listRecipes();
    await vi.advanceTimersByTimeAsync(30400);
    expect(await result).toEqual([]);
    expect(request).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("stops after two timed-out reads with a clear timeout error", async () => {
    vi.useFakeTimers();
    const request = vi.spyOn(globalThis, "fetch").mockImplementation(waitForAbort);
    const result = expect(client().listRecipes()).rejects.toMatchObject({
      name: "CookbookRequestTimeoutError", timeoutMs: 30000,
      message: "Nextcloud request timed out after 30 seconds",
    });
    await vi.advanceTimersByTimeAsync(60400);
    await result;
    expect(request).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each(["create", "update", "delete"])("does not replay a timed-out %s", async (operation) => {
    vi.useFakeTimers();
    const request = vi.spyOn(globalThis, "fetch").mockImplementation(waitForAbort);
    const api = client();
    const recipe = normalizeRecipe({ id: "42", name: "Soup" });
    const action = operation === "create" ? api.createRecipe(recipe) : operation === "update" ? api.updateRecipe(recipe) : api.deleteRecipe("42");
    const result = expect(action).rejects.toBeInstanceOf(CookbookRequestTimeoutError);
    await vi.advanceTimersByTimeAsync(15000);
    await result;
    expect(request).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("does not retry or report a timeout when the caller cancels a read", async () => {
    vi.useFakeTimers();
    const request = vi.spyOn(globalThis, "fetch").mockImplementation(waitForAbort);
    const controller = new AbortController();
    const result = expect(client()["request"]("/apps/cookbook/api/v1/recipes", { signal: controller.signal }))
      .rejects.toThrow("Fetch request has been canceled");
    await vi.advanceTimersByTimeAsync(1000);
    controller.abort();
    await result;
    expect(request).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("Nextcloud servers whose proxy strips the GET ETag", () => {
  const client = () => new CookbookClient({ serverUrl: "https://cloud.example", username: "alice", userId: "alice", appPassword: "secret" });
  const property = (tag: string) => new Response(
    `<d:multistatus xmlns:d="DAV:"><d:response><d:propstat><d:prop><d:getetag>&quot;${tag}&quot;</d:getetag></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response></d:multistatus>`,
    { status: 207 },
  );
  afterEach(() => vi.restoreAllMocks());

  it("uses the strong DAV tag only for an unchanged fresh read", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response('{"version":"old"}', { headers: { ETag: 'W/"old"' } }))
      .mockResolvedValueOnce(property("latest"))
      .mockResolvedValueOnce(new Response('{"version":"latest"}'))
      .mockResolvedValueOnce(property("latest"))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const cookbook = client();
    const result = await cookbook.getJsonWebDavVersioned("AvoCook/kitchen.json");
    expect(result).toEqual({ data: { version: "latest" }, etag: '"latest"' });
    expect(fetchMock.mock.calls.map(([, options]) => options?.method)).toEqual(["GET", "PROPFIND", "GET", "PROPFIND"]);
    expect(new Headers(fetchMock.mock.calls[1][1]?.headers).get("Depth")).toBe("0");
    await cookbook.putJsonWebDav("AvoCook/kitchen.json", {}, result.etag);
    expect(new Headers(fetchMock.mock.calls[4][1]?.headers).get("If-Match")).toBe('"latest"');
  });

  it("does not offer a write tag when the remote changes mid-read", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response('{"version":"old"}'))
      .mockResolvedValueOnce(property("first"))
      .mockResolvedValueOnce(new Response('{"version":"new"}'))
      .mockResolvedValueOnce(property("second"));
    expect(await client().getJsonWebDavVersioned("AvoCook/kitchen.json"))
      .toEqual({ data: { version: "old" }, etag: null });
  });

  it("keeps the HTTP status and request ID without retaining the server's HTML error page", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(
      "<!DOCTYPE html><html><script>window.privateSessionDetails = true;</script><li>Request ID: RequestABC123</li></html>",
      { status: 500, headers: { "Content-Type": "text/html" } },
    ));
    await expect(client().updateRecipe(normalizeRecipe({ id: "13994", name: "Test" })))
      .rejects.toMatchObject({ status: 500, body: { format: "html", requestId: "RequestABC123" } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
