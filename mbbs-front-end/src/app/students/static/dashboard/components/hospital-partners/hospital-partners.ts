import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-hospital-partners',
  imports: [],
  templateUrl: './hospital-partners.html',
  styleUrl: './hospital-partners.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HospitalPartners {
  public readonly heading = "World's top hospitals where our students work & train";

  public readonly hospitals = [
    { id: 'mayo', name: 'Mayo Clinic – Rochester' },
    { id: 'toronto', name: 'Toronto General Hospital' },
    { id: 'cleveland', name: 'Cleveland Clinic' },
    { id: 'mass-general', name: 'Massachusetts General Hospital' },
    { id: 'hopkins', name: 'The Johns Hopkins Hospital' },
  ];
}
