import {contentPage} from '@storefront/src/app/_routing/content-page';
import WeddingsScreen from '../../../storefront/content/weddings/WeddingsScreen.jsx';
import {vfFeatures} from '@storefront/src/storefront/store/store-config.js';
import NotFound from '../../../storefront/shell/not-found/NotFoundScreen';

export default contentPage('weddings', vfFeatures().weddings ? WeddingsScreen : NotFound);
