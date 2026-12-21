# Measuring useful demand

**North Star.** Count distinct companies each month that book a qualified capacity review after editing a workload. Qualification requires a real production use case, an owner willing to validate the estimate, and either $1,000 in plausible monthly savings or a documented procurement need. Count a company once per month. A saved lead, an alert request or a click on a button does not count as a booking.

The tool should be useful at renewal time or when a bill spikes. A team might visit once in a quarter and still make a large change. Repeat daily visits tell us little about that outcome.

## Three inputs

1. Edited-report completion. Divide unique visitors with valid, changed inputs and a displayed result by visitors who began editing. Exclude the preloaded example.
2. Qualified opportunity share. Divide reports above the savings threshold by all completed reports. Inspect whether a few extreme inputs distort the distribution.
3. Booking conversion. Divide verified bookings by qualified reports. Segment by acquisition channel and whether someone shared the result.

## First events

Start with edit started, valid report displayed, comparison expanded, public link created, contact consented and booking confirmed. Store an anonymous session key, coarse savings band and source channel. Keep email, free text and individual token counts out of analytics. Join a booking to a consenting lead server-side. The current prototype records reports and leads only. No calendar or analytics events are claimed.

After 200 qualified reports, fewer than three confirmed bookings would put the rate near the modeled break-even boundary. Review ten abandoned reports with consent before pursuing more traffic. If teams consistently reject model quality estimates, prioritize a replay test over new marketing channels.
