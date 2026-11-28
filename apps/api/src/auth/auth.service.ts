import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";

export interface LoginRequest {
  email: string;
  password: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
  ) {}

  async login(request: LoginRequest) {
    const demoEnabled = this.configService.get<string>("ALLOW_DEMO_LOGIN") === "true";
    const expectedEmail = this.configService.get<string>("AMIPO_DEMO_EMAIL");
    const expectedPassword = this.configService.get<string>("AMIPO_DEMO_PASSWORD");

    if (!demoEnabled) {
      throw new UnauthorizedException("Demo authentication is disabled in this environment.");
    }

    if (!expectedEmail || !expectedPassword) {
      throw new UnauthorizedException("Missing demo authentication configuration.");
    }

    if (request.email !== expectedEmail || request.password !== expectedPassword) {
      throw new UnauthorizedException("Invalid email or password.");
    }

    const tokenPayload = {
      sub: "demo-user",
      email: request.email,
      tenantId: "demo-tenant",
      role: "super_admin",
      roles: ["super_admin"],
    };

    const accessToken = this.jwtService.sign(tokenPayload);
    const refreshToken = this.jwtService.sign(tokenPayload, { secret: this.configService.get<string>("JWT_REFRESH_SECRET"), expiresIn: "7d" });

    return {
      accessToken,
      refreshToken,
      expiresIn: 900,
      user: {
        id: tokenPayload.sub,
        email: tokenPayload.email,
        tenantId: tokenPayload.tenantId,
        name: "AMIPO Administrator",
        role: tokenPayload.role,
        roles: tokenPayload.roles,
      },
    };
  }
}
