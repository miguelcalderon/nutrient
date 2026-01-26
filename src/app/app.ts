import {
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  OnDestroy,
  Signal,
  signal,
  viewChild,
  WritableSignal
} from '@angular/core';
import {distinctUntilChanged, exhaustMap, Observable, switchMap} from 'rxjs';
import {takeUntilDestroyed, toObservable} from '@angular/core/rxjs-interop';
import {NutrientService} from './services/nutrient.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
  providers: [NutrientService]
})
export class App implements OnDestroy {

  public readonly supportedExtensions: string[] = ['.pdf', '.doc', '.docx'];

  public readonly dragDropArea: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>('dragDropArea');
  public readonly fileInput: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>('fileInput');

  public readonly file: WritableSignal<File | null> = signal(null);

  private readonly nutrientService: NutrientService = inject(NutrientService);
  private readonly destroyRef: DestroyRef = inject(DestroyRef);

  private readonly init$ = toObservable(
    computed(() => ({document: this.file()}))).pipe(
    distinctUntilChanged((prev, curr) => prev.document === curr.document),
    exhaustMap(() => this.initDocumentEditor()),
    takeUntilDestroyed(this.destroyRef)
  );

  constructor() {
    this.init$.subscribe();
  }

  public ngOnDestroy(): void {
    this.nutrientService.destroy$().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }

  public clearSelectedFile(e?: MouseEvent): void {
    this.fileInput().nativeElement.remove();
    this.file.set(null);

    e?.preventDefault();
    e?.stopPropagation();
  }

  public onDragEnter(e: DragEvent): void {
    e.stopPropagation();
    e.preventDefault();
  }

  public onDragOver(e: DragEvent): void {
    if (e.dataTransfer && e.dataTransfer.types?.includes('Files')) {
      this.dragDropArea().nativeElement.classList.add('bg-primary/15!');
    }
    e.stopPropagation();
    e.preventDefault();
  }

  public onDragLeave(_: DragEvent): void {
    this.dragDropArea().nativeElement.classList.remove('bg-primary/15!');
  }

  public onDrop(e: DragEvent): void {
    const files: FileList | undefined = e.dataTransfer?.files || undefined;

    if (files) {
      this.onFilesChanged(e, files);
    }
  }

  public onFileInputChanged(e: Event): void {
    const files: FileList | undefined = (e.target as HTMLInputElement)?.files || undefined;

    if (files) {
      this.onFilesChanged(e, files);
    }
  }

  private initDocumentEditor(): Observable<unknown> {
    return this.nutrientService.createPDFEditor(this.file()!).pipe(
      takeUntilDestroyed(this.destroyRef)
    );
  }

  private onFilesChanged(e: Event, files: FileList): void {
    this.dragDropArea().nativeElement.classList.remove('bg-primary/15!');
    e.stopPropagation();
    e.preventDefault();

    const file: File | null = files.item(0);
    this.file.set(file);
  }
}
