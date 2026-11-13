export function otpTemplate(otp, expiryMinutes = 5) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>

    <body style="
      margin: 0;
      padding: 30px 15px;
      background-color: #f4f5f9;
      font-family: Arial, sans-serif;
    ">

      <div style="
        max-width: 500px;
        margin: auto;
        background-color: #ffffff;
        border-radius: 16px;
        padding: 35px 25px;
        text-align: center;
      ">

        <h1 style="
          color: #6c4ce4;
          margin-bottom: 10px;
        ">
          Saraha App
        </h1>

        <h2 style="color: #222222;">
          Verify Your Email
        </h2>

        <p style="
          color: #666666;
          font-size: 15px;
          line-height: 1.6;
        ">
          Welcome to Saraha App!
          Use the verification code below
          to complete your registration.
        </p>

        <div style="
          background-color: #f3f0ff;
          border: 1px dashed #6c4ce4;
          border-radius: 12px;
          padding: 20px;
          margin: 25px 0;
        ">
          <h1 style="
            color: #6c4ce4;
            letter-spacing: 10px;
            margin: 0;
            font-size: 32px;
          ">
            ${otp}
          </h1>
        </div>

        <p style="
          color: #777777;
          font-size: 14px;
        ">
          This code expires in ${expiryMinutes} minutes.
        </p>

        <p style="
          color: #999999;
          font-size: 12px;
          margin-top: 30px;
        ">
          If you didn't request this code,
          please ignore this email.
        </p>

        <hr style="
          border: none;
          border-top: 1px solid #eeeeee;
          margin: 25px 0;
        ">

        <p style="
          color: #aaaaaa;
          font-size: 12px;
        ">
          © 2026 Saraha App. All rights reserved.
        </p>

      </div>
    </body>
    </html>
  `;
}
