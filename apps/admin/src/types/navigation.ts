export interface NavigationSection {
  id: string;
  title: string;
  icon: string;
}

export interface AdminNavigationProps {
  sections: NavigationSection[];
  activeSectionId: string;
  onNavigate: (id: string) => void;
  gradientBackground: string;
  width: number;
  leftOffset: number;
  topOffset: number;
  headerHeight: number;
  contentGap: number;
}
