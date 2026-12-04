// Same rule as the server (server/utils/passwordRules.js), to warn the user before sending.
export function getPasswordProblem(password) {
  if (password.length < 8 || password.length > 128) {
    return "Password must be between 8 and 128 characters.";
  }
  if (!/\p{L}/u.test(password) || !/[0-9]/.test(password)) {
    return "Password must contain at least one letter and one number.";
  }
  return null;
}