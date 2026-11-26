import { Component, inject } from '@angular/core';
import {
  RouterOutlet,
  Router,
  RouterLink,
  RouterLinkActive,
} from '@angular/router';
import { SearchBox } from '@garage/catalog/ui';
import { base } from '@garage/catalog/domain';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, SearchBox],
  templateUrl: './app.html',
})
export class App {
  readonly base = base;
  readonly router = inject(Router);
}
