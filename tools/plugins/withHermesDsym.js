const { withXcodeProject } = require('expo/config-plugins');

const PHASE_NAME = '[AvoCook] Copy Hermes dSYM';
const SCRIPT = 'bash "${SRCROOT}/../tools/plugins/ios/copy-hermes-dsym.sh"';

// Adds a build phase to the app target that drops the prebuilt Hermes dSYM
// into archives, so App Store Connect can symbolicate hermesvm.framework.
module.exports = function withHermesDsym(config) {
  return withXcodeProject(config, (config) => {
    const project = config.modResults;
    const phases = project.hash.project.objects.PBXShellScriptBuildPhase || {};
    const exists = Object.values(phases).some(
      (phase) => typeof phase === 'object' && phase.name === `"${PHASE_NAME}"`,
    );
    const appTarget =
      project.pbxTargetByName(`"${config.modRequest.projectName}"`) ? project.findTargetKey(`"${config.modRequest.projectName}"`)
      : project.getFirstTarget().uuid;
    if (!exists) {
      project.addBuildPhase([], 'PBXShellScriptBuildPhase', PHASE_NAME, appTarget, {
        shellPath: '/bin/sh',
        shellScript: SCRIPT,
      });
    }
    return config;
  });
};
