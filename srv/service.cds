using { esp.costbooking as db } from '../db/schema';
using from './annotations';

service CostBookingService @(
  path    : '/odata/v4/cost-booking',
  requires: 'authenticated-user'
) {

  @odata.draft.enabled
  @(restrict: [
    { grant: '*', to: 'Admin' },
    { grant: ['READ','CREATE','UPDATE','DELETE'], to: 'ChapterLeadUser',
      where: 'chapterLead = $user.chapterLead' }
  ])
  entity CostBookings as projection on db.CostBookings;

  // Value help entities (read-only)
  @readonly entity Departments   as projection on db.Departments;
  @readonly entity ChapterLeads  as projection on db.ChapterLeads;
}
