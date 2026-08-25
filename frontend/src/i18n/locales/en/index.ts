// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
import common from "./common";
import nav from "./nav";
import auth from "./auth";
import dashboard from "./dashboard";
import kb from "./kb";
import apiKeys from "./apiKeys";
import settings from "./settings";
import documents from "./documents";
import preview from "./preview";
import apiGuide from "./apiGuide";
import mcpGateway from "./mcpGateway";
import status from "./status";
import theme from "./theme";
import language from "./language";
import form from "./form";
import demoMode from "./demoMode";

export default {
  ...common,
  nav,
  auth,
  dashboard,
  kb,
  apiKeys,
  settings,
  documents,
  preview,
  apiGuide,
  mcpGateway,
  ...status,
  theme,
  language,
  form,
  demoMode,
};
