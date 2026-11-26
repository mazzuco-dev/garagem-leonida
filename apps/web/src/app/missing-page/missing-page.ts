import { Component, inject, RESPONSE_INIT } from '@angular/core';

@Component({
  templateUrl: './missing-page.html',
})
export class MissingPage {
  constructor() {
    const response = inject(RESPONSE_INIT, { optional: true });
    if (response) response.status = 404;
  }
}
