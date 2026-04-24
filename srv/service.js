const cds = require('@sap/cds');

module.exports = (srv) => {

  // ─── Default surcharge on NEW draft ───
  srv.before('NEW', 'CostBookings.drafts', (req) => {
    console.log('[ESP] before NEW.drafts triggered');
    if (req.data) {
      req.data.surcharge = req.data.surcharge ?? 46000;
    }
    computeFields(req.data);
  });

  // ─── Currency conversion on SAVE (draft activation → active entity) ───
  srv.before('SAVE', 'CostBookings', (req) => {
    console.log('[ESP] before SAVE triggered');
    computeFields(req.data);
  });

  // ─── Currency conversion on CREATE (for drafts) ───
  srv.before('CREATE', 'CostBookings.drafts', (req) => {
    console.log('[ESP] before CREATE.drafts triggered');
    computeFields(req.data);
  });

  // ─── Currency conversion on UPDATE (for drafts) ───
  srv.before('UPDATE', 'CostBookings.drafts', (req) => {
    console.log('[ESP] before UPDATE.drafts triggered');
    computeFields(req.data);
  });

  // ─── PATCH handler for draft field updates ───
  srv.before('PATCH', 'CostBookings.drafts', (req) => {
    console.log('[ESP] before PATCH.drafts triggered');
    computeFields(req.data);
  });

  // ─── Row-level filtering for chapter leads on READ ───
  srv.before('READ', 'CostBookings', (req) => {
    if (req.user.is('Admin')) return;
    const userChapterLead = req.user.attr?.chapterLead;
    if (userChapterLead) {
      if (!req.query.SELECT.where) {
        req.query.SELECT.where = [];
      } else {
        req.query.SELECT.where.push('and');
      }
      req.query.SELECT.where.push(
        { ref: ['chapterLead'] }, '=', { val: userChapterLead }
      );
    }
  });
};

function computeFields(data) {
  if (!data) return;
  const rate = parseFloat(data.euroConversionRate) || 0;
  const srnValue = parseFloat(data.srnValue) || 0;
  const annualRate = parseFloat(data.annualRate) || 0;
  const capacityUtilized = parseFloat(data.capacityUtilized) || 0;

  if (data.surcharge === undefined || data.surcharge === null) data.surcharge = 46000;
  const surchargeVal = parseFloat(data.surcharge) || 46000;

  if (rate > 0) {
    data.annualRateEuro = round(annualRate / rate);
    data.srnValueEuro = round(srnValue / rate);
    const srnPlusSurcharge = srnValue + surchargeVal;
    data.srnValuePlusSurcharge = round(srnPlusSurcharge);
    data.plwCostBookingEuro = round(srnPlusSurcharge / rate);
    data.plwCostBookingPercent = round((srnPlusSurcharge / rate) * (capacityUtilized / 100));
    data.srnValueInEuros = round(srnValue / rate);
  } else {
    data.annualRateEuro = 0;
    data.srnValueEuro = 0;
    data.srnValuePlusSurcharge = round(srnValue + surchargeVal);
    data.plwCostBookingEuro = 0;
    data.plwCostBookingPercent = 0;
    data.srnValueInEuros = 0;
  }

  if (data.srnValue !== undefined && data.srnValue !== null) {
    data.gst = round(srnValue * 0.18);
  }
  console.log('[ESP] Computed: annualRateEuro=' + data.annualRateEuro + ', srnValueEuro=' + data.srnValueEuro);
}

function round(v) { return Math.round(v * 100) / 100; }
