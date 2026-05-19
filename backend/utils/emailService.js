const { Resend } = require('resend');
const EmailLog = require('../models/EmailLog');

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

      console.log(`\n[Resend] ---------------------------------------------`);
      console.log(`[Resend] Initiating email send...`);
      console.log(`[Resend] To: ${options.to || options.bcc}`);
      console.log(`[Resend] From: ${resendOptions.from}`);
      console.log(`[Resend] Subject: "${options.subject}"`);
      
      try {
        const { data, error } = await resend.emails.send(resendOptions);
        
        if (error) {
          console.error(`[Resend] Delivery Failed! API Error:`, JSON.stringify(error));
          throw new Error(error.message || JSON.stringify(error));
        }
        
        console.log(`[Resend] Success! Message ID: ${data?.id}`);
        console.log(`[Resend] ---------------------------------------------\n`);
        return data;
      } catch (err) {
        console.error(`[Resend] Exception caught during execution:`, err.message || err);
        console.log(`[Resend] ---------------------------------------------\n`);
        throw err;
      }
    }
  };
};

const logEmail = async (to, subject, type, status, error = null, source = "USA") => {
  try {
    await EmailLog.create({ to, subject, type, status, error, source });
  } catch (e) {
    console.error('Logging failed:', e);
  }
};

// ─── Donor Receipt Email (Ultra-Premium Responsive Theme) ───────────────────
const sendDonationReceipt = async (donor) => {
  console.log(`[Email Trace] sendDonationReceipt called for donor: ${donor.email}`);
  if (!process.env.RESEND_API_KEY) {
    console.warn('[Email Trace] RESEND_API_KEY not configured. Skipping sendDonationReceipt.');
    return;
  }

  const donorName = donor.name || 'Valued Donor';
  const amount = donor.amount ? donor.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00';
  const currency = donor.currency || 'USD';
  const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const transactionId = donor.transactionId || donor.customId || 'N/A';

  const transporter = createTransporter();
  const mailOptions = {
    from: `Patel Foundation <${process.env.EMAIL_FROM || 'donations@patelfoundation.org'}>`,
    to: donor.email,
    replyTo: 'support@mypatelfoundation.org',
    subject: `Thank you for your donation, ${donorName}`,
    html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Donation Receipt</title>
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
              <p style="font-size: 10px; font-weight: 600; color: #8a8880; text-transform: uppercase; letter-spacing: 2px; margin: 0;">Official Receipt</p>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 0 40px 40px; color: #2d2c2a; font-size: 15px; line-height: 1.6;">
              <h2 style="font-size: 20px; font-weight: 500; color: #1a1a1a; margin: 0 0 16px; letter-spacing: -0.01em;">Dear ${donorName},</h2>
              <p style="margin: 0 0 24px; color: #5a5854;">
                Thank you so much for your support. Your contribution is already being put to work to provide education, healthcare, and clean water programs across rural communities. We are deeply grateful for your trust in our mission.
              </p>

              <!-- Details Card -->
              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #fcfbfa; border: 1px solid #e8e6e0; border-radius: 6px; padding: 24px; margin-bottom: 24px;">
                <tr>
                  <td style="font-size: 12px; color: #8a8880; text-transform: uppercase; letter-spacing: 1px; padding-bottom: 8px;">Contribution</td>
                  <td align="right" style="font-size: 20px; font-weight: 600; color: #c5a880; padding-bottom: 8px;">$${amount} <span style="font-size: 12px; font-weight: 400; color: #8a8880;">${currency}</span></td>
                </tr>
                <tr>
                  <td style="font-size: 12px; color: #8a8880; text-transform: uppercase; letter-spacing: 1px; padding-bottom: 8px;">Date</td>
                  <td align="right" style="font-size: 13px; color: #2d2c2a; padding-bottom: 8px;">${date}</td>
                </tr>
                <tr>
                  <td style="font-size: 12px; color: #8a8880; text-transform: uppercase; letter-spacing: 1px;">Reference</td>
                  <td align="right" style="font-size: 12px; font-family: monospace; color: #5a5854;">${transactionId}</td>
                </tr>
              </table>

              <!-- Tax Box -->
              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="border-left: 2px solid #c5a880; padding-left: 16px; margin-bottom: 32px;">
                <tr>
                  <td style="font-size: 12px; color: #5a5854; line-height: 1.5;">
                    <strong>Tax Notice:</strong> Patel Foundation is a registered 501(c)(3) nonprofit organization. No goods or services were provided in exchange for this contribution. Please retain this receipt for your records.
                  </td>
                </tr>
              </table>

              <p style="margin: 0 0 32px; color: #2d2c2a; font-style: italic;">
                With profound gratitude,<br>
                The Patel Foundation Team
              </p>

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
                You are receiving this email because you interacted with Patel Foundation.<br>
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

  try {
    await transporter.sendMail(mailOptions);
    console.log(`[Email] Receipt sent to donor: ${donor.email}`);
    logEmail(donor.email, `Donation Receipt — Thank You!`, 'receipt', 'sent', null, donor.source || 'USA');
  } catch (error) {
    console.error(`[Email] Failed to send receipt. Error:`, error.message);
    logEmail(donor.email, `Donation Receipt — Thank You!`, 'receipt', 'failed', error.message, donor.source || 'USA');
  }
};

// ─── Admin Notification Email (Ultra-Premium Responsive Theme) ───────────────
const sendAdminNotification = async (donor) => {
  console.log(`[Email Trace] sendAdminNotification called for donor: ${donor.email}`);
  if (!process.env.RESEND_API_KEY) {
    console.warn('[Email Trace] RESEND_API_KEY not configured. Skipping sendAdminNotification.');
    return;
  }

  const adminEmail = process.env.ADMIN_EMAIL;
  const donorName = donor.isAnonymous ? 'Anonymous Donor' : (donor.name || 'Unknown');
  const amount = donor.amount ? donor.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00';
  const currency = donor.currency || 'USD';
  const date = new Date().toLocaleString('en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  const transactionId = donor.transactionId || donor.customId || 'N/A';

  const transporter = createTransporter();
  const mailOptions = {
    from: `Patel Foundation <${process.env.EMAIL_FROM || 'donations@patelfoundation.org'}>`,
    to: adminEmail,
    replyTo: 'support@mypatelfoundation.org',
    subject: `New Donation Alert: $${amount} from ${donorName}`,
    html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Admin Notification</title>
</head>
<body style="margin: 0; padding: 0; background-color: #faf9f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #faf9f6; padding: 40px 10px;">
    <tr>
      <td align="center">
        <!-- Mail Container -->
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border: 1px solid #e8e6e0; border-radius: 8px; overflow: hidden;">
          
          <!-- Top Accent Bar -->
          <tr>
            <td style="height: 4px; background-color: #c5a880; width: 100%;"></td>
          </tr>

          <!-- Header -->
          <tr>
            <td align="center" style="padding: 40px 40px 20px;">
              <img src="https://raw.githubusercontent.com/gatistwamgroup/Patelfoundationusa/main/frontend/public/assets/pflogo.png" alt="Patel Foundation" width="140" style="display: inline-block; vertical-align: middle; border: 0; outline: none; margin: 0 auto 24px; width: 140px; height: auto;">
              <p style="font-size: 10px; font-weight: 600; color: #8a8880; text-transform: uppercase; letter-spacing: 2px; margin: 0;">System Alert</p>
              <h1 style="font-size: 20px; font-weight: 500; color: #1a1a1a; margin: 8px 0 0; letter-spacing: -0.01em;">New Donation Received</h1>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 0 40px 40px; color: #2d2c2a; font-size: 15px; line-height: 1.6;">
              <!-- Large Stat Block -->
              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #fcfbfa; border: 1px solid #e8e6e0; border-radius: 6px; padding: 32px; text-align: center; margin-bottom: 24px;">
                <tr>
                  <td>
                    <p style="font-size: 11px; color: #8a8880; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 8px;">Contribution</p>
                    <p style="font-size: 36px; font-weight: 300; color: #1a1a1a; margin: 0; letter-spacing: -0.03em;">
                      <span style="font-size: 20px; font-weight: 400; color: #8a8880; vertical-align: super;">$</span>${amount} <span style="font-size: 14px; font-weight: 400; color: #8a8880;">${currency}</span>
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Details Table -->
              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="font-size: 14px; margin-bottom: 32px;">
                <tr style="border-bottom: 1px solid #f5f5f5;">
                  <td style="padding: 12px 0; color: #8a8880; font-weight: 500; width: 35%;">Donor</td>
                  <td style="padding: 12px 0; color: #2d2c2a; text-align: right;">
                    ${donorName}
                    ${donor.isAnonymous ? '<span style="background-color: #eae8e3; color: #5a5854; font-size: 9px; font-weight: 600; padding: 2px 6px; border-radius: 2px; text-transform: uppercase; margin-left: 8px;">Anonymous</span>' : ''}
                  </td>
                </tr>
                <tr style="border-bottom: 1px solid #f5f5f5;">
                  <td style="padding: 12px 0; color: #8a8880; font-weight: 500;">Email</td>
                  <td style="padding: 12px 0; color: #2d2c2a; text-align: right;"><a href="mailto:${donor.email}" style="color: #c5a880; text-decoration: none;">${donor.email}</a></td>
                </tr>
                <tr style="border-bottom: 1px solid #f5f5f5;">
                  <td style="padding: 12px 0; color: #8a8880; font-weight: 500;">Phone</td>
                  <td style="padding: 12px 0; color: #2d2c2a; text-align: right;">${donor.phone || '—'}</td>
                </tr>
                <tr style="border-bottom: 1px solid #f5f5f5;">
                  <td style="padding: 12px 0; color: #8a8880; font-weight: 500;">Date</td>
                  <td style="padding: 12px 0; color: #2d2c2a; text-align: right;">${date}</td>
                </tr>
                <tr style="border-bottom: 1px solid #f5f5f5;">
                  <td style="padding: 12px 0; color: #8a8880; font-weight: 500;">Source</td>
                  <td style="padding: 12px 0; color: #2d2c2a; text-align: right; text-transform: uppercase; font-size: 11px; letter-spacing: 1px;">${donor.source || 'USA'}</td>
                </tr>
                <tr>
                  <td style="padding: 12px 0; color: #8a8880; font-weight: 500;">Reference</td>
                  <td style="padding: 12px 0; font-family: monospace; color: #5a5854; text-align: right;">${transactionId}</td>
                </tr>
              </table>

              <!-- CTA Button -->
              <table border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td align="center">
                    <a href="https://mypatelfoundation.org/admin" style="background-color: #1a1a1a; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 4px; font-size: 12px; font-weight: 500; letter-spacing: 1px; text-transform: uppercase; display: inline-block;">Open Dashboard</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="background-color: #fcfbfa; border-top: 1px solid #e8e6e0; padding: 32px 40px; text-align: center;">
              <p style="font-size: 10px; color: #b0aeab; line-height: 1.5; margin: 0;">
                Automated administrative alert from Patel Foundation.<br>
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

  try {
    await transporter.sendMail(mailOptions);
    console.log(`[Email] Admin notification sent to: ${adminEmail}`);
    logEmail(adminEmail, `New Donation Received`, 'admin_alert', 'sent', null, donor.source || 'USA');
  } catch (error) {
    console.error(`[Email] Failed to send admin notification. Error:`, error.message);
    logEmail(adminEmail, `New Donation Received`, 'admin_alert', 'failed', error.message, donor.source || 'USA');
  }
};

// ─── Inquiry Acknowledgment Email (Luxury Minimalist Responsive) ─────────────
const sendInquiryAcknowledgment = async (inquiry) => {
  console.log(`[Email Trace] [sendInquiryAcknowledgment] Entered function.`);
  
  if (!inquiry) {
    console.error(`[Email Trace] [sendInquiryAcknowledgment] ERROR: inquiry object is null or undefined!`);
    return;
  }
  
  console.log(`[Email Trace] [sendInquiryAcknowledgment] Inquiry details: name="${inquiry.name}", email="${inquiry.email}", type="${inquiry.type}", source="${inquiry.source || 'N/A'}"`);
  
  console.log(`[Email Trace] [sendInquiryAcknowledgment] Checking environment variable existence...`);
  console.log(`[Email Trace] [sendInquiryAcknowledgment] process.env.RESEND_API_KEY is ${process.env.RESEND_API_KEY ? 'DEFINED' : 'UNDEFINED'}`);
  
  if (!process.env.RESEND_API_KEY) {
    console.warn('[Email Trace] [sendInquiryAcknowledgment] WARNING: RESEND_API_KEY is not configured in process.env! Exiting early via conditional return.');
    return;
  }

  const { name, email, type } = inquiry;
  const isVolunteer = type === 'volunteer';
  const mainTitle = isVolunteer ? 'A Journey Together' : 'Thank You For Reaching Out';
  const subTitle = isVolunteer ? 'Volunteer Application Received' : 'Message Received';
  const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  const transporter = createTransporter();
  const mailOptions = {
    from: `Patel Foundation <${process.env.EMAIL_FROM || 'donations@patelfoundation.org'}>`,
    to: email,
    replyTo: 'support@mypatelfoundation.org',
    subject: `We've received your ${type} inquiry — Patel Foundation`,
    html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${mainTitle}</title>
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
              <p style="font-size: 10px; font-weight: 600; color: #8a8880; text-transform: uppercase; letter-spacing: 2px; margin: 0;">${subTitle}</p>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 0 40px 40px; color: #2d2c2a; font-size: 15px; line-height: 1.6;">
              <h2 style="font-size: 20px; font-weight: 500; color: #1a1a1a; margin: 0 0 16px; letter-spacing: -0.01em;">Dear ${name},</h2>
              
              <p style="margin: 0 0 16px; color: #5a5854;">
                We have received your ${isVolunteer ? 'application to join our volunteer network' : 'message regarding our initiatives'}.
              </p>
              
              <p style="margin: 0 0 16px; color: #5a5854;">
                Our team is currently reviewing the details. You can expect a personalized response from our team within 24 to 48 hours.
              </p>
              
              <p style="margin: 0 0 24px; color: #5a5854;">
                At Patel Foundation, we believe every interaction is a valuable step towards a more empowered future. In the meantime, feel free to explore our latest updates and stories of impact online.
              </p>

              <p style="margin: 0 0 32px; color: #2d2c2a; font-style: italic;">
                With profound gratitude,<br>
                The Patel Foundation Team
              </p>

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
                You are receiving this email because you interacted with Patel Foundation.<br>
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

  console.log(`[Email Trace] [sendInquiryAcknowledgment] Prepared mailOptions. Subject: "${mailOptions.subject}". To: "${mailOptions.to}".`);

  try {
    console.log(`[Email Trace] [sendInquiryAcknowledgment] [Try-Block Entered] Calling transporter.sendMail (before request)...`);
    const response = await transporter.sendMail(mailOptions);
    console.log(`[Email Trace] [sendInquiryAcknowledgment] transporter.sendMail completed successfully (after request).`);
    console.log(`[Email Trace] [sendInquiryAcknowledgment] Resend API Response:`, JSON.stringify(response));
    
    console.log(`[Email Trace] [sendInquiryAcknowledgment] Logging email status to database...`);
    await logEmail(email, `Inquiry Acknowledgment`, 'acknowledgment', 'sent', null, inquiry.source || 'USA');
    console.log(`[Email Trace] [sendInquiryAcknowledgment] Successfully logged to database as 'sent'.`);
  } catch (e) {
    console.error(`[Email Trace] [sendInquiryAcknowledgment] [Catch-Block Entered] Exception caught during sendMail execution:`, e.message || e);
    console.error(`[Email Trace] [sendInquiryAcknowledgment] Full error stack trace:`, e.stack || e);
    
    console.log(`[Email Trace] [sendInquiryAcknowledgment] Logging email failure status to database...`);
    try {
      await logEmail(email, `Inquiry Acknowledgment`, 'acknowledgment', 'failed', e.message, inquiry.source || 'USA');
      console.log(`[Email Trace] [sendInquiryAcknowledgment] Successfully logged to database as 'failed'.`);
    } catch (logErr) {
      console.error(`[Email Trace] [sendInquiryAcknowledgment] FAILED to log failure status to database:`, logErr.message || logErr);
    }
    
    console.warn(`[Email Trace] [sendInquiryAcknowledgment] Exception is NOT being rethrown to prevent request failure, but the email delivery DID fail.`);
  }
  
  console.log(`[Email Trace] [sendInquiryAcknowledgment] Function execution finished.`);
};

// ─── Event Registration Receipt (Ultra-Premium Responsive Theme) ────────────
const sendEventRegistrationReceipt = async (registration) => {
  console.log(`[Email Trace] sendEventRegistrationReceipt called for: ${registration.email}`);
  if (!process.env.RESEND_API_KEY) {
    console.warn('[Email Trace] RESEND_API_KEY not configured. Skipping sendEventRegistrationReceipt.');
    return;
  }

  const { fullName, email, ticketType, guests, amount, customId, currency = 'USD' } = registration;
  const eventDate = "Saturday, October 24, 2026";
  const eventTime = "6:30 PM EST onwards";
  const eventLocation = "The Grand Ballroom, NY";
  const dateFormatted = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const amountFormatted = typeof amount === 'number' ? amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : amount;

  const transporter = createTransporter();
  const mailOptions = {
    from: `Patel Foundation <${process.env.EMAIL_FROM || 'donations@patelfoundation.org'}>`,
    to: email,
    replyTo: 'support@mypatelfoundation.org',
    subject: `Your E-Ticket Confirmed — ${fullName}`,
    html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Event Confirmation</title>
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
              <p style="font-size: 10px; font-weight: 600; color: #8a8880; text-transform: uppercase; letter-spacing: 2px; margin: 0;">Registration Confirmed</p>
              <h1 style="font-size: 20px; font-weight: 500; color: #1a1a1a; margin: 8px 0 0; letter-spacing: -0.01em;">Empowering Futures Gala</h1>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 0 40px 40px; color: #2d2c2a; font-size: 15px; line-height: 1.6;">
              <h2 style="font-size: 20px; font-weight: 500; color: #1a1a1a; margin: 0 0 16px; letter-spacing: -0.01em;">Dear ${fullName},</h2>
              <p style="margin: 0 0 24px; color: #5a5854;">
                We are pleased to confirm your ticket for the Empowering Futures Gala. Your support directly enables our work in rural communities. We look forward to sharing this memorable evening with you.
              </p>

              <!-- Details Card -->
              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #fcfbfa; border: 1px solid #e8e6e0; border-radius: 6px; padding: 24px; margin-bottom: 24px;">
                <tr>
                  <td style="font-size: 12px; color: #8a8880; text-transform: uppercase; letter-spacing: 1px; padding-bottom: 8px;">Admission Type</td>
                  <td align="right" style="font-size: 14px; font-weight: 500; color: #2d2c2a; padding-bottom: 8px;">${ticketType} Admission</td>
                </tr>
                <tr>
                  <td style="font-size: 12px; color: #8a8880; text-transform: uppercase; letter-spacing: 1px; padding-bottom: 8px;">Guests</td>
                  <td align="right" style="font-size: 14px; color: #2d2c2a; padding-bottom: 8px;">${guests} Person(s)</td>
                </tr>
                <tr>
                  <td style="font-size: 12px; color: #8a8880; text-transform: uppercase; letter-spacing: 1px; padding-bottom: 8px;">Contribution</td>
                  <td align="right" style="font-size: 16px; font-weight: 600; color: #c5a880; padding-bottom: 8px;">$${amountFormatted} <span style="font-size: 12px; font-weight: 400; color: #8a8880;">${currency}</span></td>
                </tr>
                <tr>
                  <td style="font-size: 12px; color: #8a8880; text-transform: uppercase; letter-spacing: 1px; padding-bottom: 8px;">Confirmed On</td>
                  <td align="right" style="font-size: 13px; color: #2d2c2a; padding-bottom: 8px;">${dateFormatted}</td>
                </tr>
                <tr>
                  <td style="font-size: 12px; color: #8a8880; text-transform: uppercase; letter-spacing: 1px;">Reference</td>
                  <td align="right" style="font-size: 12px; font-family: monospace; color: #5a5854;">${customId}</td>
                </tr>
              </table>

              <!-- Event Card -->
              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="border-left: 2px solid #c5a880; padding-left: 16px; margin-bottom: 32px; font-size: 13px; color: #5a5854;">
                <tr>
                  <td>
                    <strong>Event Details</strong><br>
                    Date: ${eventDate}<br>
                    Time: ${eventTime}<br>
                    Venue: ${eventLocation}
                  </td>
                </tr>
              </table>

              <p style="margin: 0 0 32px; color: #2d2c2a; font-style: italic;">
                With profound gratitude,<br>
                The Patel Foundation Team
              </p>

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
                You are receiving this email because you interacted with Patel Foundation.<br>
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

  try {
    await transporter.sendMail(mailOptions);
    console.log(`[Email] Event receipt sent to: ${email}`);
    logEmail(email, `Event Ticket Confirmed`, 'event_receipt', 'sent', null, 'USA');
  } catch (error) {
    console.error(`[Email] Failed to send event receipt. Error:`, error.message);
    logEmail(email, `Event Ticket Confirmed`, 'event_receipt', 'failed', error.message, 'USA');
  }
};

// ─── Admin Event Notification (Ultra-Premium Responsive Theme) ───────────────
const sendEventAdminNotification = async (registration) => {
  console.log(`[Email Trace] sendEventAdminNotification called for registration: ${registration.email}`);
  if (!process.env.RESEND_API_KEY) {
    console.warn('[Email Trace] RESEND_API_KEY not configured. Skipping sendEventAdminNotification.');
    return;
  }

  const adminEmail = process.env.ADMIN_EMAIL;
  const { fullName, email, phone, ticketType, guests, amount, customId, currency = 'USD' } = registration;
  const date = new Date().toLocaleString('en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  const amountFormatted = typeof amount === 'number' ? amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : amount;

  const transporter = createTransporter();
  const mailOptions = {
    from: `Patel Foundation <${process.env.EMAIL_FROM || 'donations@patelfoundation.org'}>`,
    to: adminEmail,
    replyTo: 'support@mypatelfoundation.org',
    subject: `Ticket Sold: $${amountFormatted} from ${fullName} [${ticketType}]`,
    html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Admin Event Notification</title>
</head>
<body style="margin: 0; padding: 0; background-color: #faf9f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #faf9f6; padding: 40px 10px;">
    <tr>
      <td align="center">
        <!-- Mail Container -->
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border: 1px solid #e8e6e0; border-radius: 8px; overflow: hidden;">
          
          <!-- Top Accent Bar -->
          <tr>
            <td style="height: 4px; background-color: #c5a880; width: 100%;"></td>
          </tr>

          <!-- Header -->
          <tr>
            <td align="center" style="padding: 40px 40px 20px;">
              <img src="https://raw.githubusercontent.com/gatistwamgroup/Patelfoundationusa/main/frontend/public/assets/pflogo.png" alt="Patel Foundation" width="140" style="display: inline-block; vertical-align: middle; border: 0; outline: none; margin: 0 auto 24px; width: 140px; height: auto;">
              <p style="font-size: 10px; font-weight: 600; color: #8a8880; text-transform: uppercase; letter-spacing: 2px; margin: 0;">Event Alert</p>
              <h1 style="font-size: 20px; font-weight: 500; color: #1a1a1a; margin: 8px 0 0; letter-spacing: -0.01em;">New Gala Registration</h1>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 0 40px 40px; color: #2d2c2a; font-size: 15px; line-height: 1.6;">
              <!-- Large Stat Block -->
              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #fcfbfa; border: 1px solid #e8e6e0; border-radius: 6px; padding: 32px; text-align: center; margin-bottom: 24px;">
                <tr>
                  <td>
                    <p style="font-size: 11px; color: #8a8880; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 8px;">Ticket Sale</p>
                    <p style="font-size: 36px; font-weight: 300; color: #1a1a1a; margin: 0; letter-spacing: -0.03em;">
                      <span style="font-size: 20px; font-weight: 400; color: #8a8880; vertical-align: super;">$</span>${amountFormatted} <span style="font-size: 14px; font-weight: 400; color: #8a8880;">${currency}</span>
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Details Table -->
              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="font-size: 14px; margin-bottom: 32px;">
                <tr style="border-bottom: 1px solid #f5f5f5;">
                  <td style="padding: 12px 0; color: #8a8880; font-weight: 500; width: 35%;">Guest</td>
                  <td style="padding: 12px 0; color: #2d2c2a; text-align: right;">${fullName}</td>
                </tr>
                <tr style="border-bottom: 1px solid #f5f5f5;">
                  <td style="padding: 12px 0; color: #8a8880; font-weight: 500;">Email</td>
                  <td style="padding: 12px 0; color: #2d2c2a; text-align: right;"><a href="mailto:${email}" style="color: #c5a880; text-decoration: none;">${email}</a></td>
                </tr>
                <tr style="border-bottom: 1px solid #f5f5f5;">
                  <td style="padding: 12px 0; color: #8a8880; font-weight: 500;">Phone</td>
                  <td style="padding: 12px 0; color: #2d2c2a; text-align: right;">${phone || '—'}</td>
                </tr>
                <tr style="border-bottom: 1px solid #f5f5f5;">
                  <td style="padding: 12px 0; color: #8a8880; font-weight: 500;">Ticket</td>
                  <td style="padding: 12px 0; color: #2d2c2a; text-align: right;">${ticketType} (${guests} Guests)</td>
                </tr>
                <tr style="border-bottom: 1px solid #f5f5f5;">
                  <td style="padding: 12px 0; color: #8a8880; font-weight: 500;">Date</td>
                  <td style="padding: 12px 0; color: #2d2c2a; text-align: right;">${date}</td>
                </tr>
                <tr>
                  <td style="padding: 12px 0; color: #8a8880; font-weight: 500;">Reference</td>
                  <td style="padding: 12px 0; font-family: monospace; color: #5a5854; text-align: right;">${customId}</td>
                </tr>
              </table>

              <!-- CTA Button -->
              <table border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td align="center">
                    <a href="https://mypatelfoundation.org/admin" style="background-color: #1a1a1a; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 4px; font-size: 12px; font-weight: 500; letter-spacing: 1px; text-transform: uppercase; display: inline-block;">Open Dashboard</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="background-color: #fcfbfa; border-top: 1px solid #e8e6e0; padding: 32px 40px; text-align: center;">
              <p style="font-size: 10px; color: #b0aeab; line-height: 1.5; margin: 0;">
                Automated administrative alert from Patel Foundation.<br>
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

  try {
    await transporter.sendMail(mailOptions);
    console.log(`[Email] Admin event notification sent to: ${adminEmail}`);
    logEmail(adminEmail, `Ticket Sold Alert`, 'admin_event_alert', 'sent', null, 'USA');
  } catch (error) {
    console.error(`[Email] Failed to send admin event notification. Error:`, error.message);
    logEmail(adminEmail, `Ticket Sold Alert`, 'admin_event_alert', 'failed', error.message, 'USA');
  }
};

module.exports = {
  sendDonationReceipt,
  sendAdminNotification,
  sendInquiryAcknowledgment,
  sendEventRegistrationReceipt,
  sendEventAdminNotification,
};
