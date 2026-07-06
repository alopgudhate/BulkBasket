import 'dotenv/config';
import { DataSource, DataSourceOptions } from 'typeorm';
import { Society } from '../society/entities/society.entity';
import { SocietyOnboardingRequest } from '../society/entities/society-onboarding-request.entity';
import { SuperAdmin } from '../auth/entities/super-admin.entity';
import { ItemCategory } from '../catalog/entities/item-category.entity';
import { ItemVariant } from '../catalog/entities/item-variant.entity';
import { Distributor } from '../distributor/entities/distributor.entity';
import { DistributorSocietyAssignment } from '../distributor/entities/distributor-society-assignment.entity';
import { Vendor } from '../vendor/entities/vendor.entity';
import { VendorSignupRequest } from '../vendor/entities/vendor-signup-request.entity';
import { Notification } from '../notification/entities/notification.entity';
import { Flat } from '../resident/entities/flat.entity';
import { Resident } from '../resident/entities/resident.entity';
import { OrderCycle } from '../order/entities/order-cycle.entity';
import { ResidentOrder } from '../order/entities/resident-order.entity';
import { ResidentOrderLineItem } from '../order/entities/resident-order-line-item.entity';
import { Bid } from '../bid/entities/bid.entity';
import { BidLineItem } from '../bid/entities/bid-line-item.entity';
import { BidAward } from '../bid/entities/bid-award.entity';

export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USERNAME ?? 'bulkbasket',
  password: process.env.DB_PASSWORD ?? 'bulkbasket',
  database: process.env.DB_NAME ?? 'bulkbasket',
  entities: [
    Society,
    SocietyOnboardingRequest,
    SuperAdmin,
    ItemCategory,
    ItemVariant,
    Distributor,
    DistributorSocietyAssignment,
    Vendor,
    VendorSignupRequest,
    Notification,
    Flat,
    Resident,
    OrderCycle,
    ResidentOrder,
    ResidentOrderLineItem,
    Bid,
    BidLineItem,
    BidAward,
  ],
  migrations: [__dirname + '/migrations/*.{ts,js}'],
  synchronize: false,
};

export default new DataSource(dataSourceOptions);
