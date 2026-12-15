/*
  the tests run with the computer set to new york time on purpose. every time in the
  app must be pakistan time no matter what the device says, so if any code used the
  device time zone by mistake, the tests would catch it.
*/
process.env.TZ = 'America/New_York'
