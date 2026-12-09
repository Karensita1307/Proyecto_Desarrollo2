import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { AppService } from './app.service';
import { DataSource } from 'typeorm';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService, private readonly dataSource: DataSource) {}
  @Get() getHello(): string { return this.appService.getHello(); }
  @Get('health') async getHealth() {
    try { await this.dataSource.query('SELECT 1'); return { status: 'ok', database: 'connected', timestamp: new Date().toISOString() }; }
    catch { throw new ServiceUnavailableException({ status: 'error', database: 'disconnected' }); }
  }
  @Get('version') getVersion() {
    return { version: process.env.APP_VERSION || '0.1.0', commit: process.env.GIT_COMMIT || 'local' };
  }
  @Get('metrics') async getMetrics() {
    const result = await this.dataSource.query(`SELECT
      (SELECT COUNT(*)::int FROM users) AS users,
      (SELECT COUNT(*)::int FROM rooms) AS rooms,
      (SELECT COUNT(*)::int FROM reservations) AS reservations`);
    return { uptimeSeconds: Math.floor(process.uptime()), ...result[0], memoryBytes: process.memoryUsage().rss };
  }
}
