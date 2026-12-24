const { withEntitlementsPlist } = require('expo/config-plugins');

/**
 * Strips the iOS Push Notifications (aps-environment) entitlement that
 * expo-notifications@0.32.x auto-injects during prebuild. This app only uses
 * local scheduled notifications, so it does not require APNs capability.
 */
module.exports = function withLocalNotificationsOnly(config) {
  return withEntitlementsPlist(config, (cfg) => {
    delete cfg.modResults['aps-environment'];
    return cfg;
  });
};
