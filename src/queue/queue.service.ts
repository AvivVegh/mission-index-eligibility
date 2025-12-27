import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';

@Injectable()
export class QueueService implements OnModuleDestroy {
  private readonly logger = new Logger(QueueService.name);
  private readonly processingQueues = new Map<string, AbortController>();
  private readonly defaultDelay = 1000;

  // fake queue listener
  async processQueue<T>(
    queueName: string,
    callback: (message: { message: T }) => Promise<void>,
  ): Promise<void> {
    this.logger.log(`Processing queue: ${queueName}`);

    const abortController = new AbortController();
    this.processingQueues.set(queueName, abortController);

    const delay = this.defaultDelay;

    try {
      while (!abortController.signal.aborted) {
        try {
          const message = await this.receiveMessage<T>(queueName);

          if (message) {
            await this.processMessage(callback, { message }, queueName);
          }

          await new Promise((resolve) => setTimeout(resolve, delay));
        } catch (error) {
          this.logger.error(
            `Error processing queue ${queueName}: ${error.message}`,
            error.stack,
          );
          // Continue processing even if one message fails
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }
    } catch (error) {
      this.logger.error(
        `Fatal error in queue ${queueName}: ${error.message}`,
        error.stack,
      );
      throw error;
    } finally {
      this.processingQueues.delete(queueName);
      this.logger.log(`Stopped processing queue: ${queueName}`);
    }
  }

  private async processMessage<T>(
    callback: (message: { message: T }) => Promise<void>,
    message: { message: T },
    queueName: string,
  ): Promise<void> {
    let lastError: Error | null = null;

    try {
      await callback(message);
      this.logger.debug(
        `Successfully processed message from queue: ${queueName}`,
      );
      return;
    } catch (error) {
      lastError = error as Error;
      this.logger.error(
        `Failed to process message from queue ${queueName}: ${error.message}`,
      );
    }
  }

  private async receiveMessage<T>(queueName: string): Promise<T | null> {
    this.logger.debug(`Receiving message from queue: ${queueName}`);
    // Fake implementation - returns null to simulate empty queue
    // In a real implementation, this would poll the actual queue
    return null;
  }

  async stopQueue(queueName: string): Promise<void> {
    const abortController = this.processingQueues.get(queueName);
    if (abortController) {
      abortController.abort();
      this.logger.log(`Stopping queue: ${queueName}`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    this.logger.log('Shutting down all queue processors...');
    for (const [queueName] of this.processingQueues) {
      await this.stopQueue(queueName);
    }
  }
}
