const { Resend } = require('resend');

const createTransporter = () => {
    const resend = new Resend(process.env.RESEND_API_KEY);
    return {
        sendMail: async (options) => {
            const resendOptions = {
                from: options.from,
                to: options.to,
                bcc: options.bcc,
                subject: options.subject,
                html: options.html,
                replyTo: options.replyTo || 'support@mypatelfoundation.org',
            };
            
            console.log(`\n[Resend-Newsletter] --------------------------------------`);
            console.log(`[Resend-Newsletter] Initiating bulk email send...`);
            console.log(`[Resend-Newsletter] To: ${options.to}`);
            console.log(`[Resend-Newsletter] BCC Count: ${Array.isArray(options.bcc) ? options.bcc.length : 1}`);
            console.log(`[Resend-Newsletter] From: ${resendOptions.from}`);
            console.log(`[Resend-Newsletter] Subject: "${options.subject}"`);

            try {
                const { data, error } = await resend.emails.send(resendOptions);
                if (error) {
                    console.error(`[Resend-Newsletter] Delivery Failed! API Error:`, JSON.stringify(error));
                    throw new Error(error.message || JSON.stringify(error));
                }
                
                console.log(`[Resend-Newsletter] Success! Message ID: ${data?.id}`);
                console.log(`[Resend-Newsletter] --------------------------------------\n`);
                return data;
            } catch (err) {
                console.error(`[Resend-Newsletter] Exception caught during execution:`, err.message || err);
                console.log(`[Resend-Newsletter] --------------------------------------\n`);
                throw err;
            }
        }
    };
};

const sendNewsletterBlast = async (subscribers, subject, content) => {
    if (!process.env.RESEND_API_KEY) {
        throw new Error("RESEND_API_KEY not configured");
    }

    const transporter = createTransporter();
    const recipientEmails = subscribers.map(s => s.email);
    const fromEmail = process.env.EMAIL_FROM || 'donations@patelfoundation.org';
    
    // Format paragraph breaks in content safely
    const formattedContent = content.replace(/\n/g, '<br/>');

    const mailOptions = {
        from: `Patel Foundation <${fromEmail}>`,
        to: fromEmail, // Send to self
        bcc: recipientEmails, // Everyone else is BCC
        replyTo: 'support@mypatelfoundation.org',
        subject: subject,
        html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #faf9f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #faf9f6; padding: 40px 10px;">
    <tr>
      <td align="center">
        <!-- Mail Container -->
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border: 1px solid #e8e6e0; border-radius: 8px; overflow: hidden;">
          
          <!-- Header -->
          <tr>
            <td align="center" style="padding: 40px 40px 20px;">
              <img src="https://raw.githubusercontent.com/gatistwamgroup/Patelfoundationusa/main/frontend/public/assets/pflogo.png" alt="Patel Foundation" width="140" style="display: inline-block; vertical-align: middle; border: 0; outline: none; margin: 0 auto 24px; width: 140px; height: auto;">
              <div style="width: 32px; height: 1px; background-color: #c5a880; margin: 16px auto;"></div>
              <p style="font-size: 10px; font-weight: 600; color: #8a8880; text-transform: uppercase; letter-spacing: 2px; margin: 0;">Community Update</p>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 0 40px 40px; color: #2d2c2a; font-size: 15px; line-height: 1.6;">
              <div style="color: #2d2c2a; font-size: 15px; line-height: 1.6; margin-bottom: 32px;">
                ${formattedContent}
              </div>

              <!-- CTA Button -->
              <table border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td align="center">
                    <a href="https://mypatelfoundation.org" style="background-color: #1a1a1a; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 4px; font-size: 12px; font-weight: 500; letter-spacing: 1px; text-transform: uppercase; display: inline-block;">Visit Our Website</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="background-color: #fcfbfa; border-top: 1px solid #e8e6e0; padding: 32px 40px; text-align: center;">
              <p style="font-size: 11px; color: #8a8880; line-height: 1.6; margin: 0 0 8px;">
                <strong>Patel Foundation</strong><br>
                Kavitha Village, India · <a href="mailto:support@mypatelfoundation.org" style="color: #8a8880; text-decoration: none;">support@mypatelfoundation.org</a>
              </p>
              <p style="font-size: 10px; color: #b0aeab; line-height: 1.5; margin: 0;">
                You are receiving this email because you subscribed to our newsletter at mypatelfoundation.org.<br>
                © 2026 Patel Foundation. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
    };

    return transporter.sendMail(mailOptions);
};

module.exports = { sendNewsletterBlast };
