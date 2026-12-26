const nodemailer = require("nodemailer");
const { convert } = require("html-to-text");
module.exports = class Email {
  constructor(user, url) {
    ((this.to = user.email),
      (this.firstname = user.name.split(" ")[0]),
      (this.url = url),
      (this.from = this.from = "Aya ismail <ayaismaillll06@gmail.com>"));
  }
  newTransport() {
    return nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT,
      auth: {
      user: process.env.EMAIL_USERNAME,
      pass: process.env.EMAIL_PASSWORD,
      },
    });
  }
  
  async send(subject, html) {
    const mailOptions = {
      from: this.from,
      to: this.to,
      subject,
      html,
      text: convert(html),
    };

    await this.newTransport().sendMail(mailOptions);
  }
  async sendWelcome() {
    const html = `
      <h1>Welcome to our family, ${this.firstName}!</h1>
      <p>We're happy to have you with us.</p>
    `;

    await this.send("Welcome to our family", html);
  }

  async sendPasswordReset() {
    const html = `
      <h1>Password Reset</h1>
      <p>Hi ${this.firstName},</p>
      <p>Click the link below to reset your password:</p>
      <a href="${this.url}">Reset Password</a>
      <p>This link is valid for only 10 minutes.</p>
    `;

    await this.send("Your password reset token (valid for 10 minutes)", html);
  }
};
