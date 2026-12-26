// Chicago ward offices, read from the City of Chicago's open data (refreshed daily here).
export type Ward = { ward: string; name: string; address?: string; phone?: string; email?: string; website?: string };

export const wardPage = (n: string) => `https://www.chicago.gov/city/en/about/wards/${n.padStart(2, '0')}.html`;

export async function getWards(): Promise<Ward[]> {
  try {
    const res = await fetch('https://data.cityofchicago.org/resource/htai-wnw4.json?$limit=60', { next: { revalidate: 86400 } });
    if (!res.ok) return [];
    const rows = (await res.json()) as Record<string, any>[]; // eslint-disable-line @typescript-eslint/no-explicit-any
    return rows
      .filter((r) => r.ward && r.alderman)
      .map((r) => ({
        ward: String(r.ward),
        name: String(r.alderman).replace(/^([^,]+),\s*(.+)$/, '$2 $1'),
        address: r.address, phone: r.ward_phone, email: r.email, website: r.website?.url,
      }))
      .sort((a, b) => +a.ward - +b.ward);
  } catch {
    return [];
  }
}
