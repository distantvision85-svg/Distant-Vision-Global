export interface GeoPoint {
  lat: number;
  lng: number;
  value: number;
}

// Generate a Fibonacci sphere of points for even distribution
export function generateFibonacciSphere(samples: number): {lat: number, lng: number}[] {
  const points: { lat: number; lng: number }[] = [];
  const phi = Math.PI * (3 - Math.sqrt(5)); // golden angle
  for (let i = 0; i < samples; i++) {
    const y = 1 - (i / (samples - 1)) * 2; // y goes from 1 to -1
    const radius = Math.sqrt(1 - y * y); // radius at y
    const theta = phi * i; // golden angle increment
    
    const x = Math.cos(theta) * radius;
    const z = Math.sin(theta) * radius;
    
    // Convert cartesian to lat/lng
    const lat = Math.asin(y) * (180 / Math.PI);
    const lng = Math.atan2(z, x) * (180 / Math.PI);
    points.push({ lat, lng });
  }
  return points;
}

// Approximate Earth's Magnetic Field Lines (Dipole Model)
export function getMagneticFieldLines(): number[][][] {
  const paths: number[][][] = [];
  const numLongitudes = 36; // 36 lines around the globe
  const numLShells = 3; // 3 different heights (L-shells)
  
  // Magnetic pole approx (2020)
  const northPoleLat = 86.5 * (Math.PI / 180);
  const northPoleLng = -164.0 * (Math.PI / 180);
  
  // Create rotation matrix to transform from magnetic coordinates to geographic coordinates
  // This is a simplified transformation
  
  for (let l = 1; l <= numLShells; l++) {
    const L = 1.2 + l * 0.4; // Max altitude factor at equator
    
    for (let i = 0; i < numLongitudes; i++) {
      const magLng = (i * 360 / numLongitudes) * (Math.PI / 180);
      const path: number[][] = [];
      
      // Generate points along the field line from south to north
      for (let step = -80; step <= 80; step += 4) {
        const magLat = step * (Math.PI / 180);
        
        // Dipole equation: r = L * cos^2(magLat)
        const r = L * Math.pow(Math.cos(magLat), 2);
        
        // If the field line goes underground (r < 1), skip it
        if (r < 1.0) continue;
        
        // Convert magnetic coords (r, magLat, magLng) to geographic coords
        // For visual simplicity, we'll just tilt the whole system
        // This is a rough approximation of the tilt
        
        // Cartesian in magnetic frame
        const xMag = r * Math.cos(magLat) * Math.cos(magLng);
        const yMag = r * Math.cos(magLat) * Math.sin(magLng);
        const zMag = r * Math.sin(magLat);
        
        // Rotate by 11 degrees (approx tilt) around Y axis, then rotate to pole longitude
        const tilt = 11 * (Math.PI / 180);
        const xTilt = xMag * Math.cos(tilt) + zMag * Math.sin(tilt);
        const yTilt = yMag;
        const zTilt = -xMag * Math.sin(tilt) + zMag * Math.cos(tilt);
        
        // Rotate to pole longitude
        const poleLonOffset = northPoleLng;
        const xGeo = xTilt * Math.cos(poleLonOffset) - yTilt * Math.sin(poleLonOffset);
        const yGeo = xTilt * Math.sin(poleLonOffset) + yTilt * Math.cos(poleLonOffset);
        const zGeo = zTilt;
        
        // Convert back to spherical
        const geoR = Math.sqrt(xGeo*xGeo + yGeo*yGeo + zGeo*zGeo);
        const geoLat = Math.asin(zGeo / geoR) * (180 / Math.PI);
        const geoLng = Math.atan2(yGeo, xGeo) * (180 / Math.PI);
        const alt = geoR - 1.0; // Altitude above surface
        
        path.push([geoLat, geoLng, alt]);
      }
      
      if (path.length > 0) {
        paths.push(path);
      }
    }
  }
  
  return paths;
}

// Approximate Earth's Gravity Anomaly (Sum of Gaussians for major features)
export function getGravityAnomalyData(): GeoPoint[] {
  const points = generateFibonacciSphere(15000);
  
  const anomalies = [
    { lat: -10, lng: 80, strength: -100, radius: 30 }, // Indian Ocean Low
    { lat: 0, lng: 120, strength: 60, radius: 25 },    // Indonesian High
    { lat: -20, lng: -65, strength: 50, radius: 20 },  // Andes High
    { lat: 60, lng: -30, strength: 50, radius: 20 },   // Iceland High
    { lat: 15, lng: 145, strength: -60, radius: 15 },  // Mariana Trench Low
    { lat: 60, lng: -80, strength: -40, radius: 25 },  // Hudson Bay Low
    { lat: -60, lng: 0, strength: -30, radius: 40 },   // Antarctic Low
  ];
  
  return points.map(p => {
    let anomalyValue = 0;
    
    anomalies.forEach(a => {
      // Simple Euclidean distance in degrees (approximation)
      const dLat = p.lat - a.lat;
      let dLng = p.lng - a.lng;
      // Handle wrap-around
      if (dLng > 180) dLng -= 360;
      if (dLng < -180) dLng += 360;
      
      const distSq = dLat * dLat + dLng * dLng;
      const radiusSq = a.radius * a.radius;
      
      anomalyValue += a.strength * Math.exp(-distSq / radiusSq);
    });
    
    // Add some baseline noise based on latitude (equatorial bulge effect residual)
    anomalyValue += 10 * Math.sin(p.lat * Math.PI / 180 * 6);
    
    return { lat: p.lat, lng: p.lng, value: anomalyValue };
  });
}
