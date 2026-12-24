/**
 * JSON styles for a raster Google map when no custom Map ID is set.
 * Palette: canvas #F8F9FA, surface #FFFFFF, ink #212529, hairline #ADB5BD,
 * temporary accent #5C6770. Cloud-based styling on a Map ID replaces this.
 */
export type DropGoogleMapStyle = {
  featureType?: string;
  elementType?: string;
  stylers: Record<string, string>[];
};

export const dropGoogleMapStyles: DropGoogleMapStyle[] = [
  { elementType: 'geometry', stylers: [{ color: '#F8F9FA' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#212529' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#FFFFFF' }] },
  {
    featureType: 'administrative',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#ADB5BD' }],
  },
  { featureType: 'landscape', elementType: 'geometry', stylers: [{ color: '#F8F9FA' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#EEF1F3' }] },
  { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#5C6770' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#E9ECEF' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#ADB5BD' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#212529' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#ADB5BD' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#E9ECEF' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#DEE2E6' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#5C6770' }] },
];
