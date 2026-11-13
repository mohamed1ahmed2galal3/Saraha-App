import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  host: "smtp.gmail.com",
  port: 587,
  auth: {
    user: "mohamedahmedgalal246@gmail.com",
    pass: "czod pgzi vwwb laei",
  },
});

export async function sendEmail(to, subject, html) {
  await transporter.sendMail({
    from: `"Saraha App" <mohamedahmedgalal246@gmail.com>`,
    to,
    subject,
    html,
  });
}
