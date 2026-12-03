import { Component, inject } from '@angular/core';

import { AboutPanel } from './about-panel';
import { DataService } from './data.service';
import { InfoPanel } from './info-panel';
import { LayersPanel } from './layers-panel';
import { MapView } from './map-view';
import { SearchPanel } from './search-panel';
import { StateService } from './state.service';

@Component({
  selector: 'app-root',
  imports: [MapView, LayersPanel, AboutPanel, SearchPanel, InfoPanel],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly state = inject(StateService);
  protected readonly data = inject(DataService);
}
