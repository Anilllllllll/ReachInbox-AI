import { OAuth2Client } from 'google-auth-library';
import { UserRepository } from '../repositories/UserRepository';
import { SenderRepository } from '../repositories/SenderRepository';
import { signToken } from '../utils/jwt';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import { logger } from '../config/logger';

export class AuthService {
  private userRepository = new UserRepository();
  private senderRepository = new SenderRepository();
  private googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID);

  async authenticateWithGoogle(credentialToken?: string) {
    let googleId: string;
    let email: string;
    let name: string;
    let avatar: string | undefined;

    if (credentialToken && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_ID !== 'your_google_client_id_here.apps.googleusercontent.com') {
      try {
        const ticket = await this.googleClient.verifyIdToken({
          idToken: credentialToken,
          audience: env.GOOGLE_CLIENT_ID,
        });
        const payload = ticket.getPayload();
        if (!payload || !payload.email || !payload.sub) {
          throw new AppError('Invalid Google Token payload', 400);
        }
        googleId = payload.sub;
        email = payload.email;
        name = payload.name || payload.email.split('@')[0];
        avatar = payload.picture;
      } catch (err) {
        logger.error({ err }, 'Google ID Token verification failed');
        throw new AppError('Failed to verify Google token', 400);
      }
    } else {
      // Fallback / Development mode auth (enables testing even without real Google OAuth credentials)
      logger.warn('Google Client ID not configured or mock payload provided. Using development fallback user.');
      googleId = 'dev_google_id_12345';
      email = 'demo.user@reachinbox.com';
      name = 'Demo ReachInbox User';
      avatar = 'https://lh3.googleusercontent.com/a/default-user=s96-c';
    }

    let user = await this.userRepository.findByGoogleId(googleId);

    if (!user) {
      user = await this.userRepository.create({
        googleId,
        email,
        name,
        avatar,
      });

      // Automatically create default sender for new user
      await this.senderRepository.create({
        userId: user.id,
        email: user.email,
        name: user.name,
        smtpHost: env.SMTP_HOST,
        smtpPort: env.SMTP_PORT,
        smtpUser: env.SMTP_USER,
        smtpPass: env.SMTP_PASS,
        hourlyLimit: env.DEFAULT_HOURLY_LIMIT,
      });
    }

    const token = signToken({
      userId: user.id,
      email: user.email,
    });

    return {
      user,
      token,
    };
  }

  async getCurrentUser(userId: string) {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404);
    }
    const senders = await this.senderRepository.findByUserId(userId);
    return {
      user,
      senders,
    };
  }
}
