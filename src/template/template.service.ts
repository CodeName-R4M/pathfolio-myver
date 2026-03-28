import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import * as Handlebars from 'handlebars';

@Injectable()
export class TemplateService {
  private readonly templateMap: Record<string, string> = {
    Modern: 'modern.html',
    Creative: 'creative.html',
    Minimal: 'minimal.html',
  };

  gettemps() {
    const files = fs
      .readdirSync('components')
      .filter((f) => f.endsWith('.html'));
    return { name: files };
  }

  //inserts the rag model given data into templates
  renderPortfolio(templateName: string, data: any): string {
    //chooses the template file to use
    const fileName = this.templateMap[templateName] || 'modern.html';
    const filePath = path.join('components', fileName);
    const source = fs.readFileSync(filePath, 'utf-8');

    // Compile the template with Handlebars
    const template = Handlebars.compile(source);

    // enhance the data just enough for the templates to iterate
    const context = {
      ...data,
      firstName: data.name ? data.name.split(' ')[0] : 'Portfolio',
      skillList:
        typeof data.skills === 'string'
          ? data.skills.split(',').map((s) => s.trim())
          : data.skills || [],
    };

    // Render using Handlebars
    return template(context);
  }

  //saves the portfolio html file to output folder
  savePortfolio(html: string): string {
    // create output folder if it doesnt exist
    if (!fs.existsSync('output')) {
      fs.mkdirSync('output');
    }

    const outputPath = path.join('output', 'portfolio.html');
    fs.writeFileSync(outputPath, html);
    return outputPath;
  }

  downloadPortfolio(): string {
    return path.join('output', 'portfolio.html');
  }
}
