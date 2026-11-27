import { Component, input } from '@angular/core';

@Component({
  selector: 'garage-search',
  styleUrl: './search-box.css',
  templateUrl: './search-box.html',
})
export class SearchBox {
  readonly term = input('');
}
