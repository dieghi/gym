import { CommonModule } from '@angular/common';
import { Component, OnDestroy, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

type BreathPhaseName = 'Inspira' | 'Espira' | 'Trattieni';

interface BreathPhase {
  name: BreathPhaseName;
  seconds: number;
}

interface Exercise {
  id: string;
  name: string;
  phases: BreathPhase[];
}

const STORAGE_KEY = 'respirazione-controllata.exercise';

const EXERCISES: Exercise[] = [
  {
    id: '4-6',
    name: '4-6',
    phases: [
      { name: 'Inspira', seconds: 4 },
      { name: 'Espira', seconds: 6 }
    ]
  },
  {
    id: '4-8',
    name: '4-8',
    phases: [
      { name: 'Inspira', seconds: 4 },
      { name: 'Espira', seconds: 8 }
    ]
  },
  {
    id: 'box-4',
    name: 'Box breathing 4-4-4-4',
    phases: [
      { name: 'Inspira', seconds: 4 },
      { name: 'Trattieni', seconds: 4 },
      { name: 'Espira', seconds: 4 },
      { name: 'Trattieni', seconds: 4 }
    ]
  }
];

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <main class="app-shell">
      <section class="breath-panel" aria-label="Esercizio di respirazione guidata">
        <header class="app-header">
          <p class="eyebrow">Guida vocale e timer</p>
          <h1>Respirazione controllata</h1>
        </header>

        <label class="field">
          <span>Scelta esercizio</span>
          <select
            [ngModel]="selectedExerciseId()"
            (ngModelChange)="onExerciseChange($event)"
            aria-label="Scegli esercizio">
            <option *ngFor="let exercise of exercises" [value]="exercise.id">
              {{ exercise.name }}
            </option>
          </select>
        </label>

        <div class="timer-area" [class.is-running]="isRunning()">
          <div class="progress-ring" [style.--progress]="progress()">
            <div class="timer">{{ remainingSeconds() }}</div>
          </div>
          <p class="phase">{{ currentPhase().name }}</p>
          <p class="cycle">Cicli completati: {{ cycleCount() }}</p>
        </div>

        <div class="controls" aria-label="Controlli timer">
          <button type="button" class="primary" (click)="start()" [disabled]="isRunning()">Start</button>
          <button type="button" (click)="pause()" [disabled]="!isRunning()">Pausa</button>
          <button type="button" (click)="reset()">Reset</button>
        </div>
      </section>
    </main>
  `,
  styles: [`
    :host {
      display: block;
      min-height: 100vh;
      background: linear-gradient(180deg, #edf5f3 0%, #f7f2e8 100%);
    }

    .app-shell {
      display: grid;
      min-height: 100vh;
      padding: 20px;
      place-items: center;
    }

    .breath-panel {
      width: min(100%, 460px);
      padding: 28px 20px 22px;
      background: rgba(255, 255, 255, 0.82);
      border: 1px solid #d9e1dc;
      border-radius: 8px;
      box-shadow: 0 18px 48px rgba(23, 35, 36, 0.12);
    }

    .app-header {
      margin-bottom: 22px;
      text-align: center;
    }

    .eyebrow {
      margin: 0 0 8px;
      color: #176a70;
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0;
      text-transform: uppercase;
    }

    h1 {
      margin: 0;
      font-size: clamp(2rem, 12vw, 3rem);
      line-height: 0.98;
    }

    .field {
      display: grid;
      gap: 8px;
      margin-bottom: 28px;
      color: #435150;
      font-size: 0.95rem;
      font-weight: 700;
    }

    select {
      width: 100%;
      min-height: 48px;
      padding: 0 14px;
      color: #172324;
      background: #ffffff;
      border: 1px solid #bac8c4;
      border-radius: 8px;
    }

    .timer-area {
      display: grid;
      justify-items: center;
      gap: 12px;
      margin: 8px 0 26px;
    }

    .progress-ring {
      --progress: 0;
      display: grid;
      width: min(68vw, 260px);
      aspect-ratio: 1;
      place-items: center;
      border-radius: 50%;
      background: conic-gradient(#176a70 calc(var(--progress) * 360deg), #dce6e2 0deg);
    }

    .progress-ring::before {
      grid-area: 1 / 1;
      width: 82%;
      aspect-ratio: 1;
      content: "";
      background: #ffffff;
      border-radius: 50%;
      box-shadow: inset 0 0 0 1px #e5ece8;
    }

    .timer {
      z-index: 1;
      grid-area: 1 / 1;
      color: #172324;
      font-size: clamp(5rem, 28vw, 8.6rem);
      font-weight: 800;
      line-height: 1;
    }

    .phase {
      margin: 0;
      color: #176a70;
      font-size: clamp(1.8rem, 9vw, 2.7rem);
      font-weight: 800;
    }

    .cycle {
      margin: 0;
      color: #596664;
      font-size: 0.95rem;
    }

    .controls {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
    }

    button {
      min-height: 48px;
      color: #172324;
      background: #ffffff;
      border: 1px solid #bac8c4;
      border-radius: 8px;
      font-weight: 800;
      cursor: pointer;
    }

    button.primary {
      color: #ffffff;
      background: #176a70;
      border-color: #176a70;
    }

    button:disabled {
      cursor: not-allowed;
      opacity: 0.46;
    }

    button:focus-visible,
    select:focus-visible {
      outline: 3px solid #f0b45b;
      outline-offset: 3px;
    }

    @media (min-width: 720px) {
      .breath-panel {
        padding: 36px 32px 28px;
      }
    }
  `]
})
export class AppComponent implements OnDestroy {
  readonly exercises = EXERCISES;
  readonly selectedExerciseId = signal(this.getInitialExerciseId());
  readonly phaseIndex = signal(0);
  readonly remainingSeconds = signal(this.currentPhase().seconds);
  readonly isRunning = signal(false);
  readonly cycleCount = signal(0);

  readonly selectedExercise = computed(() => {
    return this.exercises.find((exercise) => exercise.id === this.selectedExerciseId()) ?? this.exercises[0];
  });
  readonly progress = computed(() => {
    const phase = this.currentPhase();
    return Math.max(0, Math.min(1, (phase.seconds - this.remainingSeconds()) / phase.seconds));
  });

  private intervalId: number | undefined;

  ngOnDestroy(): void {
    this.clearTimer();
  }

  currentPhase(): BreathPhase {
    const exercise = this.exercises.find((item) => item.id === this.selectedExerciseId()) ?? this.exercises[0];
    return exercise.phases[this.phaseIndex()] ?? exercise.phases[0];
  }

  onExerciseChange(exerciseId: string): void {
    this.selectedExerciseId.set(exerciseId);
    localStorage.setItem(STORAGE_KEY, exerciseId);
    this.reset();
  }

  start(): void {
    if (this.isRunning()) {
      return;
    }

    this.isRunning.set(true);
    this.speak(this.currentPhase().name);
    this.intervalId = window.setInterval(() => this.tick(), 1000);
  }

  pause(): void {
    this.isRunning.set(false);
    this.clearTimer();
  }

  reset(): void {
    this.pause();
    this.phaseIndex.set(0);
    this.cycleCount.set(0);
    this.remainingSeconds.set(this.currentPhase().seconds);
    window.speechSynthesis?.cancel();
  }

  private tick(): void {
    if (this.remainingSeconds() > 1) {
      this.remainingSeconds.update((value) => value - 1);
      return;
    }

    this.advancePhase();
  }

  private advancePhase(): void {
    const exercise = this.selectedExercise();
    const nextIndex = (this.phaseIndex() + 1) % exercise.phases.length;

    if (nextIndex === 0) {
      this.cycleCount.update((value) => value + 1);
    }

    this.phaseIndex.set(nextIndex);
    this.remainingSeconds.set(this.currentPhase().seconds);
    this.speak(this.currentPhase().name);
  }

  private clearTimer(): void {
    if (this.intervalId !== undefined) {
      window.clearInterval(this.intervalId);
      this.intervalId = undefined;
    }
  }

  private speak(text: string): void {
    if (!('speechSynthesis' in window)) {
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'it-IT';
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }

  private getInitialExerciseId(): string {
    const saved = localStorage.getItem(STORAGE_KEY);
    return this.exercises.some((exercise) => exercise.id === saved) ? saved as string : this.exercises[0].id;
  }
}
