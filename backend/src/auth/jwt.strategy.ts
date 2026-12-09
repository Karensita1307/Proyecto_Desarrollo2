import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    super({
      // Extrae el token del header "Authorization: Bearer <token>"
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      // Usa el mismo secreto que usaremos para firmar el token
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  // Si el token es válido, esto se adjunta a la petición (req.user)
  async validate(payload: any) {
    return { userId: payload.sub, email: payload.email, role: payload.role };
  }
}