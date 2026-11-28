import { Controller, Get, Req, UseGuards } from "@nestjs/common";

import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";

@Controller("users")
export class UsersController {
  @UseGuards(JwtAuthGuard)
  @Get("me")
  getCurrentUser(@Req() req: any) {
    return {
      id: req.user.id,
      email: req.user.email,
      tenantId: req.user.tenantId,
      role: req.user.role,
      roles: req.user.roles,
    };
  }
}
