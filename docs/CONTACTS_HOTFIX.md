# V0.91 Contacts stability hotfix

Overlay the update zip at the repository root on V0.91. It also contains the earlier CI test corrections. No migration, environment changes, or resets.

The enquiry list can receive PostgreSQL timestamps with up to six fractional digits. The strict localized date formatter previously accepted only three. The formatter now accepts microseconds, and the inbox renders an em dash rather than throwing for an invalid timestamp. Invalid ready responses give an unavailable message. Existing enquiry records and access checks are unchanged.

After deployment, log into the test business owner account, open Business Operations, select Contacts, wait for the enquiry inbox, switch to another module and back, and refresh. Check both locales and existing records. If the screen still fails, capture the browser console exception and associated network status (omit credentials, tokens and personal data).

Regression checks cover real database timestamps in authenticated HTTP tests and synthetic microsecond/invalid date records in the browser operations test.
