import { Controller, Get, Query, UseGuards, Logger } from '@nestjs/common';
import { QuoteService, Quote } from './quote.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

@ApiTags('quotes')
@Controller('quotes')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class QuoteController {
  private readonly logger = new Logger(QuoteController.name);

  constructor(private readonly quoteService: QuoteService) {}

  @Get('random')
  @ApiOperation({ summary: 'Get a random quote' })
  @ApiResponse({ status: 200, description: 'Returns a random quote' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 503, description: 'Service unavailable' })
  async getRandomQuote(): Promise<Quote> {
    this.logger.log('GET /quotes/random endpoint called');
    return this.quoteService.getRandomQuote();
  }

  @Get('search')
  @ApiOperation({ summary: 'Search quotes by author' })
  @ApiQuery({ name: 'author', required: true, description: 'Author name to search for' })
  @ApiResponse({ status: 200, description: 'Returns quotes by the specified author' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 503, description: 'Service unavailable' })
  async getQuotesByAuthor(@Query('author') author: string): Promise<Quote[]> {
    this.logger.log(`GET /quotes/search?author=${author} endpoint called`);
    return this.quoteService.getQuotesByAuthor(author);
  }
}
