import { Component, inject } from '@angular/core';
import { RouterOutlet, Router } from '@angular/router';
import { SearchBox } from '@garage/web/ui-catalog';
import { base } from '@garage/shared/domain-catalog';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SearchBox],
  templateUrl: './app.html',
})
export class App {
  readonly base = base;
  readonly router = inject(Router);
}
