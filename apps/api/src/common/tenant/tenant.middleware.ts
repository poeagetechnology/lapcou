import { Injectable, NestMiddleware } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction) {
    const tenantId =
      (req.headers["x-tenant-id"] as string | undefined) ??
      (req as Request & { user?: { tenantId?: string } }).user?.tenantId ??
      "demo-tenant";

    (req as Request & { tenantId?: string }).tenantId = tenantId;
    next();
  }
}
