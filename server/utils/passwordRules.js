// Password rules shared by the signup route.
function getPasswordProblem(password) {
  if (typeof password !== "string" || password.length < 8 || password.length > 128) {
    return "Password must be between 8 and 128 characters.";
  }
  if (!/\p{L}/u.test(password) || !/[0-9]/.test(password)) {
    return "Password must contain at least one letter and one number.";
  }
  return null;
}

module.exports = { getPasswordProblem };