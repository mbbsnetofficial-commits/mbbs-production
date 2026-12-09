import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AgencyTokenService } from '../services/agency-token.service';
import { AgencyAuthService } from '../services/agency-auth.service';
import { Icon, IconName } from '../../shared/ui/icon/icon';

interface NavItem {
  label: string;
  route: string;
  icon: IconName;
  badge?: string;
}

@Component({
  selector: 'app-agency-layout',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet, Icon],
  templateUrl: './agency-layout.component.html',
  styleUrl: './agency-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AgencyLayoutComponent {
  protected readonly tokenService = inject(AgencyTokenService);
  protected readonly authService = inject(AgencyAuthService);
  protected readonly router = inject(Router);

  protected readonly sidebarMobileOpen = signal(false);
  protected readonly userMenuOpen = signal(false);

  protected readonly user = this.tokenService.currentUser;
  protected readonly agency = this.tokenService.currentAgency;

  protected readonly userInitials = computed(() => {
    const name = this.user()?.full_name?.trim() || 'Agency User';
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((n) => n[0]?.toUpperCase())
      .join('');
  });

  protected readonly roleBadge = computed(() => {
    const role = this.user()?.role;
    switch (role) {
      case 'AGENCY_OWNER':
        return 'Owner';
      case 'AGENCY_ADMIN':
        return 'Admin';
      case 'AGENCY_COUNSELOR':
        return 'Counsellor';
      case 'AGENCY_PROCESSOR':
        return 'Processor';
      default:
        return 'Team';
    }
  });

  protected readonly verificationStatus = computed(() => {
    return this.agency()?.verification_status || 'pending_verification';
  });

  protected readonly navItems: NavItem[] = [
    { label: 'Dashboard', route: '/agencies/dashboard', icon: 'dashboard' },
    { label: 'Student Leads', route: '/agencies/leads', icon: 'authors' },
    { label: 'Applications', route: '/agencies/applications', icon: 'graduation-cap' },
    { label: 'Offers & Admissions', route: '/agencies/offers', icon: 'sparkles' },
    { label: 'Collaborations', route: '/agencies/collaborations', icon: 'globe' },
    { label: 'Team Members', route: '/agencies/team', icon: 'categories' },
    { label: 'Agency Profile & KYC', route: '/agencies/workspace', icon: 'settings' }
  ];

  toggleSidebar(): void {
    this.sidebarMobileOpen.update((v) => !v);
  }

  closeSidebar(): void {
    this.sidebarMobileOpen.set(false);
  }

  toggleUserMenu(): void {
    this.userMenuOpen.update((v) => !v);
  }

  closeUserMenu(): void {
    this.userMenuOpen.set(false);
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => {
        void this.router.navigate(['/agencies/auth/login']);
      },
      error: () => {
        void this.router.navigate(['/agencies/auth/login']);
      }
    });
  }
}
