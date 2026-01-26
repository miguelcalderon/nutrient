import {Injectable} from '@angular/core';
import NutrientViewer, {Configuration, Instance} from '@nutrient-sdk/viewer';
import {defer, finalize, from, Observable, switchMap, take, tap} from 'rxjs';

const defaultViewerOptions: Configuration = {
  container: '',
  document: '',
  licenseKey: '',
  baseUrl: `${location.protocol}//${location.host}/public/`
};

@Injectable()
export class NutrientService {

  private instance?: Instance;

  public createPDFEditor(file: File | null): Observable<Instance | void> {
    if (!file) {
      return this.destroy$();
    }

    const documentUrl = URL.createObjectURL(file);

    return this.destroy$().pipe(
      switchMap(() => from(NutrientViewer.load({...defaultViewerOptions, document: documentUrl, container: '#nutrient-container'}))),
      tap((instance: Instance) => this.initInstance(instance)),
      finalize(() => URL.revokeObjectURL(documentUrl))
    );
  }

  public destroy$(): Observable<void> {
    return defer(() => {
      if (this.instance) {
        NutrientViewer.unload(this.instance);
      }

      this.instance = undefined;

      return from(Promise.resolve());
    });
  }

  private initInstance(instance: Instance): void {
    this.instance = instance;
  }
}
