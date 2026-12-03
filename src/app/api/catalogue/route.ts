import { ACTIVITIES, CROWD_BUCKETS, CROWD_FIELDS, POLLUTIONS, PRODUCTS, SWALLOWED, SYMPTOMS } from "@/lib/domain";
import { json } from "@/lib/api";

export async function GET() {
  return json({ activities: ACTIVITIES, crowdBuckets: CROWD_BUCKETS, crowdFields: CROWD_FIELDS, pollutions: POLLUTIONS, products: PRODUCTS, swallowed: SWALLOWED, symptoms: SYMPTOMS, reminderDelaysMinutes: [15, 1440, 2880] });
}
