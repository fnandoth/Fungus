import type { QueueState, RepeatMode } from '../../../shared/types';

export class QueueModule {
  private state: QueueState = {
    queue: [],
    currentIndex: 0,
    shuffle: false,
    repeat: 'off',
    history: [],
  };

  public setQueue(trackIds: string[], startIndex = 0): QueueState {
    this.state = {
      ...this.state,
      queue: [...trackIds],
      currentIndex: Math.max(0, Math.min(startIndex, Math.max(0, trackIds.length - 1))),
    };
    return this.getState();
  }

  public getState(): QueueState {
    return {
      queue: [...this.state.queue],
      currentIndex: this.state.currentIndex,
      shuffle: this.state.shuffle,
      repeat: this.state.repeat,
      history: [...this.state.history],
    };
  }

  public hydrate(state: QueueState): QueueState {
    this.state = {
      queue: [...state.queue],
      currentIndex: Math.max(0, Math.min(state.currentIndex, Math.max(0, state.queue.length - 1))),
      shuffle: state.shuffle,
      repeat: state.repeat,
      history: [...state.history],
    };
    return this.getState();
  }

  public setRepeat(mode: RepeatMode): QueueState {
    this.state.repeat = mode;
    return this.getState();
  }

  public toggleShuffle(): QueueState {
    this.state.shuffle = !this.state.shuffle;
    return this.getState();
  }

  public next(): string | null {
    if (this.state.queue.length === 0) {
      return null;
    }

    const current = this.state.queue[this.state.currentIndex];
    if (current) {
      this.state.history.push(current);
    }

    if (this.state.repeat === 'one') {
      return this.state.queue[this.state.currentIndex] ?? null;
    }

    if (this.state.shuffle) {
      this.state.currentIndex = Math.floor(Math.random() * this.state.queue.length);
      return this.state.queue[this.state.currentIndex] ?? null;
    }

    if (this.state.currentIndex + 1 < this.state.queue.length) {
      this.state.currentIndex += 1;
      return this.state.queue[this.state.currentIndex] ?? null;
    }

    if (this.state.repeat === 'all') {
      this.state.currentIndex = 0;
      return this.state.queue[0] ?? null;
    }

    return null;
  }

  public previous(): string | null {
    if (this.state.queue.length === 0) {
      return null;
    }

    if (this.state.history.length > 0) {
      const previousTrack = this.state.history.pop() ?? null;
      if (previousTrack) {
        const idx = this.state.queue.indexOf(previousTrack);
        if (idx >= 0) {
          this.state.currentIndex = idx;
        }
      }
      return previousTrack;
    }

    if (this.state.currentIndex > 0) {
      this.state.currentIndex -= 1;
      return this.state.queue[this.state.currentIndex] ?? null;
    }

    return this.state.queue[0] ?? null;
  }

  public enqueueNext(trackId: string): QueueState {
    if (this.state.queue.length === 0) {
      this.state.queue = [trackId];
      this.state.currentIndex = 0;
      return this.getState();
    }

    this.state.queue.splice(this.state.currentIndex + 1, 0, trackId);
    return this.getState();
  }

  public enqueueEnd(trackId: string): QueueState {
    this.state.queue.push(trackId);
    if (this.state.queue.length === 1) {
      this.state.currentIndex = 0;
    }
    return this.getState();
  }

  public clear(): QueueState {
    this.state = {
      ...this.state,
      queue: [],
      currentIndex: 0,
      history: [],
    };
    return this.getState();
  }
}
