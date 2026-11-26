import { Component, input } from '@angular/core';
import { base } from '@garage/catalog/domain';

@Component({
  selector: 'garage-search',
  styleUrl: './search-box.css',
  templateUrl: './search-box.html',
})
export class SearchBox {
  readonly base = base;
  readonly term = input('');
}
