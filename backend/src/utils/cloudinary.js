const { v2: cloudinary } = require('cloudinary');
cloudinary.config({
  cloud_name: 'dkzirn7jd',
  api_key: '213866779385455',
  api_secret: 'LDKstzFmC-S7C-wnPaEt7b8ApFo',
  secure: true
});
module.exports = cloudinary;
