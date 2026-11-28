import { Body, Controller, Post, UnauthorizedException } from "@nestjs/common";

import { AuthService } from "./auth.service";

export class LoginDto {
  email!: string;
  password!: string;
}

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("login")
  async login(@Body() body: LoginDto) {
    if (!body?.email || !body?.password) {
      throw new UnauthorizedException("Email and password are required.");
    }

    return this.authService.login({
      email: body.email,
      password: body.password,
    });
  }
}
