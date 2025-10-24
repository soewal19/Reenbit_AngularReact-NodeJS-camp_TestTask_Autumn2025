import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

export interface Quote {
  id: number;
  quote: string;
  author: string;
}

@Injectable()
export class QuoteService {
  private readonly logger = new Logger(QuoteService.name);
  private readonly apiUrl = 'https://dummyjson.com/quotes/random';

  constructor(private readonly httpService: HttpService) {}

  async getRandomQuote(): Promise<Quote> {
    this.logger.log('Fetching random quote from API');

    try {
      const quote = await firstValueFrom(
        this.httpService.get<Quote>(this.apiUrl).pipe(
          map((response) => response.data),
          catchError((error) => {
            this.logger.error('Failed to fetch quote from API', error.message);
            throw new HttpException(
              'Failed to fetch quote from external API',
              HttpStatus.SERVICE_UNAVAILABLE,
            );
          }),
        ),
      );

      this.logger.log(`Successfully fetched quote: "${quote.quote}" by ${quote.author}`);
      return quote;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      this.logger.error('Unexpected error while fetching quote', error);
      throw new HttpException(
        'An unexpected error occurred',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getQuotesByAuthor(author: string): Promise<Quote[]> {
    this.logger.log(`Fetching quotes by author: ${author}`);

    try {
      const response = await firstValueFrom(
        this.httpService.get<{ quotes: Quote[] }>('https://dummyjson.com/quotes').pipe(
          map((response) => response.data),
          catchError((error) => {
            this.logger.error('Failed to fetch quotes from API', error.message);
            throw new HttpException(
              'Failed to fetch quotes from external API',
              HttpStatus.SERVICE_UNAVAILABLE,
            );
          }),
        ),
      );

      const filteredQuotes = response.quotes.filter((q) =>
        q.author.toLowerCase().includes(author.toLowerCase()),
      );

      this.logger.log(`Found ${filteredQuotes.length} quotes by ${author}`);
      return filteredQuotes;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      this.logger.error('Unexpected error while fetching quotes', error);
      throw new HttpException(
        'An unexpected error occurred',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
