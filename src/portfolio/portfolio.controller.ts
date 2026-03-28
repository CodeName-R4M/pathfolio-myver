import { Controller, Post, Body } from '@nestjs/common';
import { PortfolioService } from './portfolio.service';

// "/portfolio" routes here

@Controller('portfolio')
export class PortfolioController {
  constructor(private readonly portfolioService: PortfolioService) {}

  //makes a portfolio usin gthe user user's request

  @Post('/generate')
  async generatePortfolio(@Body() body: Record<string, any>) {
    let portfolio = await this.portfolioService.generate(body);
    return portfolio;
  }
  //does the same as /portfolio/generate i only 
  //made this for testing and not needed here anymore

  @Post('/')
  async generateAtRoot(@Body() body: Record<string, any>) {
    let portfolio = await this.portfolioService.generate(body);
    return portfolio;
  }
}
