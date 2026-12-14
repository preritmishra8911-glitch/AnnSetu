const crypto = require('crypto');
module.exports = () => String(crypto.randomInt(1000, 10000)); // 4 digits
