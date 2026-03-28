import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { TemplateService } from '../template/template.service';

@Injectable()
export class PortfolioService {
  constructor(
    private readonly httpService: HttpService,
    private readonly templateService: TemplateService,
  ) {}

  // main function for generating portfolio,
  // this function converges all different things into a
  // single response json file to return
  async generate(data: Record<string, any>): Promise<object> {
    const startTime = Date.now();
    const getElapsed = () => `+${Date.now() - startTime}ms`;

    console.log(
      `[PortfolioService] 🚀 Generating portfolio for: ${data?.name || 'Unknown'} (Template: ${data?.templateName || 'Modern'}) ${getElapsed()}`,
    );

    //first fetches template name to use

    const templateName = data?.templateName || 'Modern';
    //enhances the datas using ai models so (almost) every content
    // of the request may look professional enough to put in portfolio
    const portfolioData = await this.preparePortfolioData(data, startTime);

    //since the data is clean now enough
    // datas are innjected into the template files

    const html = this.templateService.renderPortfolio(
      templateName,
      portfolioData,
    );
    //after making the html file saving it to output folder using
    // this function
    const path = this.templateService.savePortfolio(html);

    console.log(
      `[PortfolioService] ✨ Portfolio generated successfully ${getElapsed()}`,
    );

    return { success: true, html, path };
  }

  //enhances anything given to this using rag model in a single batch call to reduce latency
  private async enhancePortfolioData(data: any, startTime: number) {
    const getElapsed = () => `+${Date.now() - startTime}ms`;
    const contentsToEnhance: Record<string, string> = {};

    if (data.about) {
      contentsToEnhance['about'] = data.about;
    }

    if (Array.isArray(data.projects)) {
      data.projects.forEach((p, i) => {
        if (p.description) {
          contentsToEnhance[`project_${i}`] = p.description;
        }
      });
    }

    if (Array.isArray(data.experiences)) {
      data.experiences.forEach((e, i) => {
        if (e.description) {
          contentsToEnhance[`experience_${i}`] = e.description;
        }
      });
    }

    const count = Object.keys(contentsToEnhance).length;
    console.log(
      `[PortfolioService] ✨ Enhancing ${count} sections via AI... ${getElapsed()}`,
    );
    if (count === 0) return data;

    try {
      const prompt = `Rewrite the following text contents professionally for a portfolio.
      The input is a JSON object where keys are IDs and values are strings.
      Return ONLY a valid JSON object with the same keys but professionally rewritten values.
      Ensure the output is strictly JSON, no backticks, no preamble.
      
      Input: ${JSON.stringify(contentsToEnhance)}`;

      const { data: response } = await firstValueFrom(
        this.httpService.post(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${process.env.GEMINI_API_KEY}`,
          {
            contents: [
              {
                parts: [
                  {
                    text: prompt,
                  },
                ],
              },
            ],
          },
          {
            headers: {
              'Content-Type': 'application/json',
            },
          },
        ),
      );

      const responseText =
        response?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '{}';
      let enhancedContents: any = {};
      try { 
        const cleanedJson = responseText
          .replace(/^```json/, '')
          .replace(/```$/, '')
          .trim();
        enhancedContents = JSON.parse(cleanedJson);
      } catch (e) {
        console.error(
          `[PortfolioService] ❌ Failed to parse AI JSON response ${getElapsed()}`,
        );
        return data;
      }

      console.log(
        `[PortfolioService] ✨ AI Enhanced Contents ${getElapsed()}:\n${JSON.stringify(enhancedContents, null, 2)}`,
      );

      // Map back the results
      if (enhancedContents.about) {
        data.about = enhancedContents.about;
      }

      if (Array.isArray(data.projects)) {
        data.projects.forEach((p, i) => {
          if (enhancedContents[`project_${i}`]) {
            p.description = enhancedContents[`project_${i}`];
          }
        });
      }

      if (Array.isArray(data.experiences)) {
        data.experiences.forEach((e, i) => {
          if (enhancedContents[`experience_${i}`]) {
            e.description = enhancedContents[`experience_${i}`];
          }
        });
      }
    } catch (error) {
      // If batch fails, return original data quietly
    }

    return data;
  }

  //gets projects from url given from request
  private async fetchGithubProjects(
    githubUrl: string,
    startTime: number,
  ): Promise<any[]> {
    const getElapsed = () => `+${Date.now() - startTime}ms`;
    try {
      if (!githubUrl) return [];

      const parts = githubUrl.split('github.com/');
      const username = parts[1]
        ? parts[1].split('/')[0].replace(/\/$/, '')
        : githubUrl.trim();

      console.log(
        `[PortfolioService] 📦 Fetching repositories for user: ${username} ${getElapsed()}`,
      );

      //fetches last 6 repos which got worked on
      // GitHub API requires a User-Agent header
      const response = await firstValueFrom(
        this.httpService.get(
          `https://api.github.com/users/${username}/repos?sort=updated&per_page=6`,
          {
            headers: {
              'User-Agent': 'NestJS-Portfolio-Generator',
            },
          },
        ),
      );

      const repos = response.data;
      if (!Array.isArray(repos)) {
        console.error(
          `[PortfolioService] ❌ GitHub API error: Response is not an array ${getElapsed()}`,
          repos,
        );
        return [];
      }

      const filtered = repos.filter((repo: any) => !repo.fork);
      console.log(
        `[PortfolioService] 📦 Fetched projects for GitHub user: ${username} ${getElapsed()}:\n${JSON.stringify(filtered, null, 2)}`,
      );

      return filtered.map((repo: any) => ({
        name: repo.name,
        description:
          repo.description ||
          (repo.language ? `A ${repo.language} project` : 'A GitHub project'),
        url: repo.html_url,
        language: repo.language || 'Unknown',
      }));
    } catch (error) {
      console.error(
        `[PortfolioService] ❌ Failed to fetch GitHub projects ${getElapsed()}:`,
        error.message,
      );
      return [];
    }
  }

  //refine the body of request to use for html
  private async preparePortfolioData(
    data: Record<string, any>,
    startTime: number,
  ): Promise<Record<string, any>> {
    const getElapsed = () => `+${Date.now() - startTime}ms`;
    let portfolioData = { ...data };

    if (portfolioData.githubUrl && !portfolioData.projects) {
      portfolioData.projects = await this.fetchGithubProjects(
        portfolioData.githubUrl,
        startTime,
      );
    }
    //sends the rest of request data to another function
    // clean the data before putting them into portfolio
    portfolioData = await this.enhancePortfolioData(portfolioData, startTime);

    console.log(
      `[PortfolioService] ✅ Final Portfolio Data Ready ${getElapsed()}:\n${JSON.stringify(portfolioData, null, 2)}`,
    );

    return portfolioData;
  }
}
