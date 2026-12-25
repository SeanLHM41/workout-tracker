export const USERNAME_RULE = 'Username must be 3 to 30 letters, numbers, dots, dashes or underscores';

export const isValidUsername = (username) => /^[A-Za-z0-9._-]{3,30}$/.test(username);
