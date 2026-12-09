import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-overseas-guidance',
  imports: [],
  templateUrl: './overseas-guidance.html',
  styleUrl: './overseas-guidance.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OverseasGuidance {
  public readonly primaryHeading = 'Overseas Education Consultants Chennai | Study Overseas agency';
  public readonly secondaryHeading = 'Expert Guidance for Studies in Overseas';
}
