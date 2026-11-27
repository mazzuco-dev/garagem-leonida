import { Component, inject } from '@angular/core';
import {
  RouterOutlet,
  Router,
  RouterLink,
  RouterLinkActive,
} from '@angular/router';
import { SearchBox } from '@garage/catalog/ui';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, SearchBox],
  templateUrl: './app.html',
})
export class App {
  readonly router = inject(Router);
}
