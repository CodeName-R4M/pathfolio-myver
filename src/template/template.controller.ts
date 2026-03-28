import { Controller, Get } from '@nestjs/common';
import { TemplateService } from './template.service';

@Controller('/api/templates')
export class TemplateController {
  constructor(private readonly templateService: TemplateService) {}

  //check available templates from server

  @Get('')
  apiGetTemplates(): object {
    return {
      success: true,
      templates: this.templateService.gettemps(),
    };
  }

  //download a finished portfolio html file
  //work should be done here to return only the respective user's html file
  //will work on that after auth module

  @Get('/download-html')
  downloadHtml(): string {
    return this.templateService.downloadPortfolio();
  }
}
