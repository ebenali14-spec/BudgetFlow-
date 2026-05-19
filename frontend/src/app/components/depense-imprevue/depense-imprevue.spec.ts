import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DepenseImprevue } from './depense-imprevue';

describe('DepenseImprevue', () => {
  let component: DepenseImprevue;
  let fixture: ComponentFixture<DepenseImprevue>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DepenseImprevue]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DepenseImprevue);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
