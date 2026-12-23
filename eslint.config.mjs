import js from "@eslint/js";
import globals from "globals";

export default [
  js.configs.recommended,
  {
    files: ["scripts/*.js"],
    languageOptions: { sourceType: "script", globals: globals.browser },
    rules: { curly: ["error", "all"], eqeqeq: "error", "prefer-const": "error" },
  },
];
