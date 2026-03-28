import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { TemplateService } from './template/template.service';


//handles all / routes here

@Controller('')
export class AppController {
  constructor(private readonly appService: AppService, private readonly templateService: TemplateService) {}
  //health checker route for backend service
  @Get()
  sayhello(): Object {
    console.log("function working");
    return {
      message: 'Hello World!',
    };
  }

  //check available templates from server

  @Get('/templates')
  getTemplates(): object {
    console.log("templates:", this.templateService.gettemps());
    return {
      success: true,
      templates: this.templateService.gettemps(),
    };
  }
}